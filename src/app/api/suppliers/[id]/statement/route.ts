import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// GET /api/suppliers/[id]/statement - كشف حساب مورد
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supplierId = parseInt(params.id);
    const db = getDatabase();

    // الحصول على بيانات المورد
    const supplier = db.prepare('SELECT * FROM suppliers WHERE id = ?').get(supplierId) as any;
    if (!supplier) {
      return NextResponse.json({ success: false, error: 'المورد غير موجود' }, { status: 404 });
    }

    // الحصول على فواتير الشراء من المورد
    const purchaseInvoices = db.prepare(`
      SELECT 
        id, invoice_number, invoice_date, total, paid_amount, remaining_amount, status,
        'purchase_invoice' as transaction_type, 
        0 as debit,
        total as credit
      FROM purchase_invoices 
      WHERE supplier_id = ?
      ORDER BY invoice_date DESC
    `).all(supplierId) as any[];

    // الحصول من سندات الصرف (دفعات للمورد)
    const paymentVouchers = db.prepare(`
      SELECT 
        id, voucher_number, voucher_date, amount, notes, status,
        'payment_voucher' as transaction_type,
        amount as debit,
        0 as credit
      FROM payment_vouchers 
      WHERE supplier_id = ?
      ORDER BY voucher_date DESC
    `).all(supplierId) as any[];



    // الحصول من مرتجعات الشراء
    const purchaseReturns = db.prepare(`
      SELECT
        id, return_number, return_date, total, status,
        'purchase_return' as transaction_type,
        total as debit,
        0 as credit
      FROM purchase_returns
      WHERE supplier_id = ?
      ORDER BY return_date DESC
    `).all(supplierId) as any[];

    // دمج جميع المعاملات وترتيبها حسب التاريخ
    const allTransactions = [
      ...purchaseInvoices.map(t => ({
        ...t,
        date: t.invoice_date,
        description: `فاتورة شراء رقم ${t.invoice_number}`,
        reference: t.invoice_number
      })),
      ...paymentVouchers.map(t => ({
        ...t,
        date: t.voucher_date,
        description: `سند صرف رقم ${t.voucher_number}`,
        reference: t.voucher_number
      })),
      ...purchaseReturns.map(t => ({
        ...t,
        date: t.return_date,
        description: `مرتج شراء رقم ${t.return_number}`,
        reference: t.return_number
      }))
    ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    // حساب الإجماليات
    const totalDebit = paymentVouchers.reduce((sum, v) => sum + (v.amount || 0), 0) +
                      purchaseReturns.reduce((sum, v) => sum + (v.total || 0), 0);
    const totalCredit = purchaseInvoices.reduce((sum, inv) => sum + (inv.total || 0), 0);
    const netBalance = totalCredit - totalDebit;

    return NextResponse.json({
      success: true,
      data: {
        supplier,
        transactions: allTransactions,
        summary: {
          total_debit: totalDebit,
          total_credit: totalCredit,
          net_balance: netBalance,
          current_balance: supplier.current_balance || 0
        }
      }
    });
  } catch (error) {
    console.error('خطأ في جلب كشف حساب المورد:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في جلب كشف حساب المورد' },
      { status: 500 }
    );
  }
}