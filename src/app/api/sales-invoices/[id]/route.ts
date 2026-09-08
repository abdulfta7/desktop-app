import { NextRequest, NextResponse } from 'next/server';
import { query, execute, transaction } from '@/lib/db';
import { getDatabase, query as sqliteQuery } from '@/lib/db-sqlite';

// الحصول على فاتورة بيع مع تفاصيلها
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const invoiceId = parseInt(params.id);
    const db = getDatabase();

    const invoice = db.prepare(`
      SELECT si.*,
             c.name    as customer_name,
             c.phone   as customer_phone,
             c.address as customer_address,
             c.tax_number as customer_tax_number,
             w.name    as warehouse_name
      FROM sales_invoices si
      LEFT JOIN customers c  ON si.customer_id  = c.id
      LEFT JOIN warehouses w ON si.warehouse_id = w.id
      WHERE si.id = ?
    `).get(invoiceId) as any;

    if (!invoice) {
      return NextResponse.json(
        { success: false, error: 'فاتورة البيع غير موجودة' },
        { status: 404 }
      );
    }

    const details = db.prepare(`
      SELECT sid.*,
             p.name as product_name,
             p.code as product_code,
             u.name as unit_name
      FROM sales_invoice_details sid
      LEFT JOIN products p ON sid.product_id = p.id
      LEFT JOIN units    u ON p.unit_id       = u.id
      WHERE sid.sales_invoice_id = ?
      ORDER BY sid.id
    `).all(invoiceId);

    const company = db.prepare('SELECT * FROM company_data LIMIT 1').get();

    return NextResponse.json({
      success: true,
      data: { ...invoice, details, company }
    });
  } catch (error) {
    console.error('خطأ في جلب فاتورة البيع:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في جلب فاتورة البيع' },
      { status: 500 }
    );
  }
}

// تحديث فاتورة بيع
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const invoiceId = parseInt(params.id);
    const body = await request.json();
    console.log('بيانات تعديل الفاتورة:', body);
    
    const {
      invoice_date, customer_id, warehouse_id, sales_representative,
      payment_method, paid_amount = 0, due_date, items, discount, tax_rate, notes, status
    } = body;

    // التحقق من حالة الفاتورة
    const currentInvoice = await query('SELECT status FROM sales_invoices WHERE id = ?', [invoiceId]);
    if (currentInvoice.length === 0) {
      return NextResponse.json(
        { success: false, error: 'فاتورة البيع غير موجودة' },
        { status: 404 }
      );
    }

    if (currentInvoice[0].status === 'posted') {
      return NextResponse.json(
        { success: false, error: 'لا يمكن تعديل فاتورة مرحلة' },
        { status: 400 }
      );
    }

    // التحقق من المخزون في حالة تعديل الفاتورة
    if (items && items.length > 0) {
      // الحصول على التفاصيل القديمة لحساب الفرق - استخدام استعلام متزامن
      const oldDetails = sqliteQuery(`
        SELECT product_id, quantity 
        FROM sales_invoice_details 
        WHERE sales_invoice_id = ?
      `, [invoiceId]) as any[];
      
      const oldQuantities: Record<number, number> = {};
      if (Array.isArray(oldDetails)) {
        oldDetails.forEach(d => {
          oldQuantities[d.product_id] = (oldQuantities[d.product_id] || 0) + d.quantity;
        });
      }

      console.log('تعديل فاتورة:', { invoiceId, oldQuantities, oldDetails, items });

      for (const item of items) {
        if (!item.product_id) continue;
        const balance = sqliteQuery('SELECT quantity FROM inventory_balance WHERE product_id = ? AND warehouse_id = ?', [parseInt(item.product_id), parseInt(warehouse_id)]);
        const available = balance.length > 0 ? balance[0].quantity : 0;
        const oldQty = oldQuantities[parseInt(item.product_id)] || 0;
        const newQty = parseFloat(item.quantity);
        const requiredQty = newQty - oldQty; // الكمية الإضافية المطلوبة
        
        console.log('فحص صنف:', { 
          productId: item.product_id, 
          available, 
          oldQty, 
          newQty, 
          requiredQty,
          balanceResult: balance
        });
        
        // إذا لم يكن هناك تفاصيل قديمة، نعتبرها فاتورة جديدة
        // في هذه الحالة، نتحقق من الكمية الكاملة
        if (oldDetails.length === 0) {
          if (newQty > available) {
            return NextResponse.json(
              { success: false, error: `الكمية المطلوبة (${newQty}) أكبر من الرصيد المتاح (${available}) للصنف` },
              { status: 400 }
            );
          }
        } else {
          // فقط إذا كانت الكمية الجديدة أكبر من القديمة نتحقق من الرصيد
          if (requiredQty > 0 && requiredQty > available) {
            return NextResponse.json(
              { success: false, error: `الكمية الإضافية المطلوبة (${requiredQty}) أكبر من الرصيد المتاح (${available}) للصنف` },
              { status: 400 }
            );
          }
        }
      }
    }

    // تحديث الفاتورة باستخدام transaction
    transaction(() => {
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
          `UPDATE sales_invoices 
           SET invoice_date = ?, customer_id = ?, warehouse_id = ?, sales_representative = ?,
               payment_method = ?, due_date = ?, subtotal = ?, discount = ?, tax = ?, 
               total = ?, paid_amount = ?, remaining_amount = ?, notes = ?, status = ?
           WHERE id = ?`,
          [
            invoice_date,
            customer_id,
            warehouse_id,
            sales_representative || null,
            payment_method || null,
            due_date || null,
            subtotal,
            totalDiscount,
            total_tax,
            finalTotal,
            parseFloat(paid_amount) || 0,
            Math.max(0, finalTotal - (parseFloat(paid_amount) || 0)),
            notes || null,
            status || 'draft',
            invoiceId
          ]
        );

        // حذف التفاصيل القديمة
        execute('DELETE FROM sales_invoice_details WHERE sales_invoice_id = ?', [invoiceId]);

        // إضافة التفاصيل الجديدة
        for (const item of invoiceItems) {
          execute(
            `INSERT INTO sales_invoice_details 
             (sales_invoice_id, product_id, quantity, unit_price, discount, tax_rate, tax_amount, total)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              invoiceId,
              item.product_id,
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
          `UPDATE sales_invoices 
           SET invoice_date = ?, customer_id = ?, warehouse_id = ?, sales_representative = ?,
               payment_method = ?, due_date = ?, notes = ?, status = ?
           WHERE id = ?`,
          [
            invoice_date,
            customer_id,
            warehouse_id,
            sales_representative || null,
            payment_method || null,
            due_date || null,
            notes || null,
            status || 'draft',
            invoiceId
          ]
        );
      }
    });

    return NextResponse.json({
      success: true,
      message: 'تم تحديث فاتورة البيع بنجاح'
    });
  } catch (error) {
    console.error('خطأ في تحديث فاتورة البيع:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في تحديث فاتورة البيع' },
      { status: 500 }
    );
  }
}

// حذف فاتورة بيع
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const invoiceId = parseInt(params.id);

    // التحقق من حالة الفاتورة
    const currentInvoice = await query('SELECT status FROM sales_invoices WHERE id = ?', [invoiceId]);
    if (currentInvoice.length === 0) {
      return NextResponse.json(
        { success: false, error: 'فاتورة البيع غير موجودة' },
        { status: 404 }
      );
    }

    if (currentInvoice[0].status === 'posted') {
      return NextResponse.json(
        { success: false, error: 'لا يمكن حذف فاتورة مرحلة' },
        { status: 400 }
      );
    }

    execute('DELETE FROM sales_invoices WHERE id = ?', [invoiceId]);

    return NextResponse.json({
      success: true,
      message: 'تم حذف فاتورة البيع بنجاح'
    });
  } catch (error) {
    console.error('خطأ في حذف فاتورة البيع:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في حذف فاتورة البيع' },
      { status: 500 }
    );
  }
}