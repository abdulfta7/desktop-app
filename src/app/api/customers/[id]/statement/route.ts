import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';

// GET /api/customers/[id]/statement - كشف حساب عميل
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const customerId = parseInt(params.id);
    const db = getDatabase();

    // الحصول على بيانات العميل
    const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(customerId) as any;
    if (!customer) {
      return NextResponse.json({ success: false, error: 'العميل غير موجود' }, { status: 404 });
    }

    // الحصول على فواتير البيع للعميل
    const salesInvoices = db.prepare(`
      SELECT 
        id, invoice_number, invoice_date, total, paid_amount, remaining_amount, status,
        'sales_invoice' as transaction_type, 
        total as debit,
        0 as credit
      FROM sales_invoices 
      WHERE customer_id = ?
      ORDER BY invoice_date DESC
    `).all(customerId) as any[];

    // الحصول من سندات القبض (إيداعات العميل)
    const receiptVouchers = db.prepare(`
      SELECT 
        id, voucher_number, voucher_date, amount, notes, status,
        'receipt_voucher' as transaction_type,
        0 as debit,
        amount as credit
      FROM receipt_vouchers 
      WHERE customer_id = ?
      ORDER BY voucher_date DESC
    `).all(customerId) as any[];



    // الحصول من مرتجعات المبيعات
    const salesReturns = db.prepare(`
      SELECT
        id, return_number, return_date, total, status,
        'sales_return' as transaction_type,
        0 as debit,
        total as credit
      FROM sales_returns
      WHERE customer_id = ?
      ORDER BY return_date DESC
    `).all(customerId) as any[];

    // دمج جميع المعاملات وترتيبها حسب التاريخ
    const allTransactions = [
      ...salesInvoices.map(t => ({
        ...t,
        date: t.invoice_date,
        description: `فاتورة بيع رقم ${t.invoice_number}`,
        reference: t.invoice_number
      })),
      ...receiptVouchers.map(t => ({
        ...t,
        date: t.voucher_date,
        description: `سند قبض رقم ${t.voucher_number}`,
        reference: t.voucher_number
      })),
      ...salesReturns.map(t => ({
        ...t,
        date: t.return_date,
        description: `مرتج بيع رقم ${t.return_number}`,
        reference: t.return_number
      }))
    ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    // حساب الإجماليات
    const totalDebit = salesInvoices.reduce((sum, inv) => sum + (inv.total || 0), 0);
    const totalCredit = receiptVouchers.reduce((sum, v) => sum + (v.amount || 0), 0) +
                      salesReturns.reduce((sum, v) => sum + (v.total || 0), 0);
    const netBalance = totalDebit - totalCredit;

    return NextResponse.json({
      success: true,
      data: {
        customer,
        transactions: allTransactions,
        summary: {
          total_debit: totalDebit,
          total_credit: totalCredit,
          net_balance: netBalance,
          current_balance: customer.current_balance || 0
        }
      }
    });
  } catch (error) {
    console.error('خطأ في جلب كشف حساب العميل:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في جلب كشف حساب العميل' },
      { status: 500 }
    );
  }
}