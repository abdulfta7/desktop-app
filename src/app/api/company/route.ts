import { NextRequest, NextResponse } from 'next/server';
import { query, execute } from '@/lib/db';

// الحصول على بيانات الشركة
export async function GET(request: NextRequest) {
  try {
    const companyData = await query(`
      SELECT id, name, name_en, logo_url, address, phone, fax, email, website, 
             tax_number, commercial_register, currency, created_at, updated_at
      FROM company_data
      LIMIT 1
    `);

    if (companyData.length === 0) {
      return NextResponse.json({ success: true, data: null });
    }

    return NextResponse.json({ success: true, data: companyData[0] });
  } catch (error) {
    console.error('خطأ في جلب بيانات الشركة:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في جلب بيانات الشركة' },
      { status: 500 }
    );
  }
}

// تحديث بيانات الشركة
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, name_en, logo_url, address, phone, fax, email, website, tax_number, commercial_register, currency } = body;

    if (!name) {
      return NextResponse.json(
        { success: false, error: 'اسم الشركة مطلوب' },
        { status: 400 }
      );
    }

    // التحقق من وجود بيانات شركة
    const existing = await query('SELECT id FROM company_data LIMIT 1');

    if (existing.length > 0) {
      // تحديث البيانات الموجودة
      execute(
        `UPDATE company_data
         SET name = ?, name_en = ?, logo_url = ?, address = ?, phone = ?, fax = ?,
             email = ?, website = ?, tax_number = ?, commercial_register = ?, currency = ?,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [
          name,
          name_en || null,
          logo_url || null,
          address || null,
          phone || null,
          fax || null,
          email || null,
          website || null,
          tax_number || null,
          commercial_register || null,
          currency || 'ج.م',
          existing[0].id
        ]
      );
    } else {
      // إضافة بيانات جديدة
      execute(
        `INSERT INTO company_data (name, name_en, logo_url, address, phone, fax, email, website, tax_number, commercial_register, currency)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          name,
          name_en || null,
          logo_url || null,
          address || null,
          phone || null,
          fax || null,
          email || null,
          website || null,
          tax_number || null,
          commercial_register || null,
          currency || 'ج.م'
        ]
      );
    }

    return NextResponse.json({
      success: true,
      message: 'تم تحديث بيانات الشركة بنجاح'
    });
  } catch (error) {
    console.error('خطأ في تحديث بيانات الشركة:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ في تحديث بيانات الشركة' },
      { status: 500 }
    );
  }
}