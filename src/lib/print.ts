export interface PrintOptions {
  title?: string;
  companyName?: string;
  showHeader?: boolean;
  showFooter?: boolean;
  date?: Date;
}

export function printElement(elementId: string, options: PrintOptions = {}) {
  const element = document.getElementById(elementId);
  if (!element) {
    console.error(`Element with id ${elementId} not found`);
    return;
  }

  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    console.error('Failed to open print window');
    return;
  }

  const {
    title = 'طباعة',
    companyName = 'نظام الإدارة والمحاسبة',
    showHeader = true,
    showFooter = true,
    date = new Date()
  } = options;

  const styles = `
    <style>
      @media print {
        body {
          font-family: Arial, sans-serif;
          direction: rtl;
          margin: 0;
          padding: 20px;
        }
        .print-header {
          text-align: center;
          margin-bottom: 20px;
          padding-bottom: 10px;
          border-bottom: 2px solid #333;
        }
        .print-header h1 {
          margin: 0;
          font-size: 24px;
          color: #333;
        }
        .print-header .company-name {
          font-size: 18px;
          color: #666;
          margin-top: 5px;
        }
        .print-header .date {
          font-size: 14px;
          color: #999;
          margin-top: 5px;
        }
        .print-content {
          margin: 20px 0;
        }
        .print-footer {
          text-align: center;
          margin-top: 20px;
          padding-top: 10px;
          border-top: 1px solid #ccc;
          font-size: 12px;
          color: #666;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin: 10px 0;
        }
        th, td {
          border: 1px solid #ddd;
          padding: 8px;
          text-align: right;
        }
        th {
          background-color: #f5f5f5;
          font-weight: bold;
        }
        .text-right { text-align: right; }
        .text-left { text-align: left; }
        .text-center { text-align: center; }
        .font-bold { font-weight: bold; }
        .mb-4 { margin-bottom: 16px; }
        .mt-4 { margin-top: 16px; }
        .p-4 { padding: 16px; }
        .border { border: 1px solid #ddd; }
        .border-b { border-bottom: 1px solid #ddd; }
        .border-t { border-top: 1px solid #ddd; }
        .grid { display: grid; }
        .grid-cols-2 { grid-template-columns: repeat(2, 1fr); }
        .grid-cols-3 { grid-template-columns: repeat(3, 1fr); }
        .gap-4 { gap: 16px; }
        .text-sm { font-size: 14px; }
        .text-lg { font-size: 18px; }
        .text-xl { font-size: 20px; }
        .text-2xl { font-size: 24px; }
        .text-gray-500 { color: #666; }
        .text-gray-600 { color: #555; }
        .text-green-600 { color: #16a34a; }
        .text-red-600 { color: #dc2626; }
        .text-blue-600 { color: #2563eb; }
        .bg-gray-50 { background-color: #f9fafb; }
        .bg-green-50 { background-color: #f0fdf4; }
        .bg-red-50 { background-color: #fef2f2; }
        .bg-blue-50 { background-color: #eff6ff; }
        .rounded { border-radius: 8px; }
        .shadow { box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
        .hidden-print { display: none !important; }
        @page {
          margin: 20mm;
        }
      }
    </style>
  `;

  let headerHTML = '';
  if (showHeader) {
    headerHTML = `
      <div class="print-header">
        <h1>${title}</h1>
        <div class="company-name">${companyName}</div>
        <div class="date">${new Date(date).toLocaleDateString('ar-EG')}</div>
      </div>
    `;
  }

  let footerHTML = '';
  if (showFooter) {
    footerHTML = `
      <div class="print-footer">
        <p>تمت الطباعة بواسطة نظام الإدارة والمحاسبة</p>
        <p>${new Date().toLocaleString('ar-EG')}</p>
      </div>
    `;
  }

  printWindow.document.write(`
    <!DOCTYPE html>
    <html lang="ar" dir="rtl">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${title}</title>
      ${styles}
    </head>
    <body>
      ${headerHTML}
      <div class="print-content">
        ${element.innerHTML}
      </div>
      ${footerHTML}
    </body>
    </html>
  `);

  printWindow.document.close();

  // Wait for the content to load before printing
  setTimeout(() => {
    printWindow.print();
  }, 250);
}

export function printInvoice(invoiceData: any, type: 'sales' | 'purchase') {
  const isSales = type === 'sales';
  const title = isSales ? 'فاتورة بيع' : 'فاتورة شراء';

  // توحيد مصادر البيانات: الـ API بيرجع details أو items
  const lineItems: any[] = invoiceData.details || invoiceData.items || [];

  const printWindow = window.open('', '_blank');
  if (!printWindow) return;

  const fmt = (n: number | string) =>
    Number(n || 0).toLocaleString('ar-EG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  /* ─── حساب الإجماليات من التفاصيل إذا كانت ناقصة في الرأس ─── */
  const subtotalCalc = lineItems.reduce((s: number, i: any) => s + (Number(i.quantity) * Number(i.unit_price)), 0);
  const discCalc = lineItems.reduce((s: number, i: any) => {
    const lineBase = Number(i.quantity) * Number(i.unit_price);
    return s + lineBase * (Number(i.discount || 0) / 100);
  }, 0);
  const taxCalc = lineItems.reduce((s: number, i: any) => s + Number(i.tax_amount || 0), 0);
  const subtotal = Number(invoiceData.subtotal || subtotalCalc);
  const discount = Number(invoiceData.discount || discCalc);
  const tax = Number(invoiceData.tax || taxCalc);
  const total = Number(invoiceData.total || (subtotal - discount + tax));
  const paidAmount = Number(invoiceData.paid_amount || 0);
  const remaining = Number(invoiceData.remaining_amount ?? (total - paidAmount));

  /* ─── صفوف الأصناف ─── */
  const rowsHTML = lineItems.length
    ? lineItems.map((item: any, idx: number) => {
      const qty = Number(item.quantity || 0);
      const price = Number(item.unit_price || 0);
      const disc = Number(item.discount || 0);
      const lineBase = qty * price;
      const lineDisc = lineBase * (disc / 100);
      const lineTax = Number(item.tax_amount || 0);
      const lineTotal = Number(item.total ?? (lineBase - lineDisc + lineTax));

      return `
        <tr>
          <td class="center">${idx + 1}</td>
          <td class="center mono">${item.product_code || '-'}</td>
          <td>${item.product_name || '-'}</td>
          <td class="center">${item.unit_name || '-'}</td>
          <td class="center num">${fmt(qty)}</td>
          <td class="center num">${fmt(price)}</td>
          <td class="center num">${disc > 0 ? disc + '%' : '-'}</td>
          <td class="center num">${lineTax > 0 ? fmt(lineTax) : '-'}</td>
          <td class="center num bold">${fmt(lineTotal)}</td>
        </tr>`;
    }).join('')
    : `<tr><td colspan="9" class="center" style="color:#999;padding:20px">لا توجد أصناف</td></tr>`;

  /* ─── بيانات الطرف الآخر ─── */
  const partyTitle = isSales ? 'بيانات العميل' : 'بيانات المورد';
  const partyName = isSales ? (invoiceData.customer_name || '-') : (invoiceData.supplier_name || '-');
  const partyPhone = isSales ? (invoiceData.customer_phone || '-') : (invoiceData.supplier_phone || '-');
  const partyAddr = isSales ? (invoiceData.customer_address || '-') : (invoiceData.supplier_address || '-');
  const partyTax = isSales ? (invoiceData.customer_tax_number || '') : (invoiceData.supplier_tax_number || invoiceData.supplier?.tax_number || '');

  const company = invoiceData.company || {};
  const companyName = company.name || 'نظام المحاسبة';
  const companyAddr = company.address || '';
  const companyPhone = company.phone || '';
  const companyTax = company.tax_number || '';
  const currency = company.currency || 'ج.م';

  printWindow.document.write(`<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <title>${title} - ${invoiceData.invoice_number || ''}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Segoe UI', Tahoma, Arial, sans-serif;
      direction: rtl;
      font-size: 13px;
      color: #1a1a1a;
      background: #fff;
      padding: 0;
    }

    .page {
      width: 210mm;
      min-height: 297mm;
      margin: 0 auto;
      padding: 12mm 14mm 14mm;
      display: flex;
      flex-direction: column;
    }

    /* ─── الرأس ─── */
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 3px solid #1e3a5f;
      padding-bottom: 14px;
      margin-bottom: 18px;
    }
    .company-block { flex: 1; }
    .company-name {
      font-size: 22px;
      font-weight: 900;
      color: #1e3a5f;
      line-height: 1.2;
    }
    .company-meta { font-size: 11.5px; color: #555; margin-top: 5px; line-height: 1.7; }

    .invoice-title-block { text-align: left; min-width: 180px; }
    .invoice-type {
      font-size: 26px;
      font-weight: 900;
      color: #1e3a5f;
      text-align: left;
    }
    .invoice-badge {
      display: inline-block;
      background: ${isSales ? '#166534' : '#1e3a5f'};
      color: #fff;
      font-size: 11px;
      padding: 3px 10px;
      border-radius: 20px;
      margin-top: 4px;
      font-weight: 700;
    }
    .invoice-number-box {
      margin-top: 8px;
      font-size: 13px;
      color: #333;
      text-align: left;
    }
    .invoice-number-box span { font-weight: 700; color: #1e3a5f; font-size: 15px; }

    /* ─── معلومات الفاتورة ─── */
    .info-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      margin-bottom: 18px;
    }
    .info-box {
      background: #f4f7fb;
      border-radius: 8px;
      padding: 12px 14px;
      border: 1px solid #dde4ef;
    }
    .info-box-title {
      font-size: 11px;
      font-weight: 800;
      color: #1e3a5f;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 8px;
      border-bottom: 1px solid #dde4ef;
      padding-bottom: 5px;
    }
    .info-line {
      display: flex;
      gap: 6px;
      margin-bottom: 4px;
      font-size: 12.5px;
    }
    .info-label { color: #666; min-width: 80px; }
    .info-value { color: #1a1a1a; font-weight: 600; }

    /* ─── جدول الأصناف ─── */
    .items-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 18px;
      font-size: 12.5px;
    }
    .items-table thead tr {
      background: #1e3a5f;
      color: #fff;
    }
    .items-table th {
      padding: 9px 8px;
      font-weight: 700;
      font-size: 12px;
      border: none;
    }
    .items-table tbody tr:nth-child(even) { background: #f7f9fc; }
    .items-table tbody tr:hover { background: #eef2f8; }
    .items-table td {
      padding: 8px 8px;
      border-bottom: 1px solid #e5eaf2;
    }
    .center { text-align: center; }
    .num    { text-align: center; font-variant-numeric: tabular-nums; }
    .bold   { font-weight: 700; }
    .mono   { font-family: monospace; font-size: 11.5px; }

    /* ─── الإجماليات ─── */
    .totals-section {
      display: flex;
      justify-content: flex-end;
      margin-bottom: 18px;
    }
    .totals-box {
      width: 280px;
      border: 1px solid #dde4ef;
      border-radius: 8px;
      overflow: hidden;
    }
    .total-row {
      display: flex;
      justify-content: space-between;
      padding: 7px 14px;
      font-size: 12.5px;
      border-bottom: 1px solid #eee;
    }
    .total-row:last-child { border-bottom: none; }
    .total-label { color: #555; }
    .total-value { font-weight: 600; font-variant-numeric: tabular-nums; }
    .total-grand {
      background: #1e3a5f;
      color: #fff;
      font-size: 14px;
      font-weight: 800;
      padding: 10px 14px;
    }
    .total-grand .total-label,
    .total-grand .total-value { color: #fff; }
    .total-paid { background: #f0fdf4; }
    .total-remaining { background: #fff7ed; }
    .total-remaining .total-value { color: #b45309; }

    /* ─── ملاحظات وتوقيعات ─── */
    .notes-section {
      margin-bottom: 18px;
      padding: 10px 14px;
      background: #fffbeb;
      border: 1px solid #fde68a;
      border-radius: 8px;
      font-size: 12.5px;
    }
    .notes-label { font-weight: 700; color: #92400e; margin-bottom: 4px; }

    .signatures {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 20px;
      margin-top: auto;
      padding-top: 24px;
    }
    .sig-box {
      text-align: center;
      border-top: 1.5px solid #1e3a5f;
      padding-top: 8px;
      font-size: 12px;
      color: #444;
      font-weight: 600;
    }

    /* ─── تذييل ─── */
    .footer {
      margin-top: 16px;
      padding-top: 10px;
      border-top: 1.5px solid #1e3a5f;
      text-align: center;
      font-size: 11px;
      color: #777;
    }
    .footer-brand { color: #1e3a5f; font-weight: 700; }

    /* ─── ختم الحالة ─── */
    .status-stamp {
      position: absolute;
      top: 40mm;
      left: 20mm;
      border: 4px solid ${invoiceData.status === 'posted' ? '#166534' : '#92400e'};
      color: ${invoiceData.status === 'posted' ? '#166534' : '#92400e'};
      font-size: 20px;
      font-weight: 900;
      padding: 6px 16px;
      border-radius: 6px;
      transform: rotate(-15deg);
      opacity: 0.25;
      pointer-events: none;
      white-space: nowrap;
    }

    @page { size: A4; margin: 0; }
    @media print { body { padding: 0; } .page { padding: 12mm 14mm; } }
  </style>
</head>
<body>
<div class="page" style="position:relative">

  <div class="status-stamp">${invoiceData.status === 'posted' ? 'مرحّلة' : 'مسودة'}</div>

  <!-- الرأس -->
  <div class="header">
    <div class="company-block">
      <div class="company-name">${companyName}</div>
      <div class="company-meta">
        ${companyAddr ? `📍 ${companyAddr}<br>` : ''}
        ${companyPhone ? `📞 ${companyPhone}<br>` : ''}
        ${companyTax ? `الرقم الضريبي: ${companyTax}` : ''}
      </div>
    </div>
    <div class="invoice-title-block">
      <div class="invoice-type">${title}</div>
      <div><span class="invoice-badge">${invoiceData.status === 'posted' ? '✓ مرحّلة' : 'مسودة'}</span></div>
      <div class="invoice-number-box">
        رقم: <span>${invoiceData.invoice_number || invoiceData.id}</span>
      </div>
    </div>
  </div>

  <!-- معلومات الفاتورة والطرف الآخر -->
  <div class="info-row">
    <div class="info-box">
      <div class="info-box-title">بيانات الفاتورة</div>
      <div class="info-line"><span class="info-label">رقم الفاتورة</span><span class="info-value">${invoiceData.invoice_number || invoiceData.id}</span></div>
      <div class="info-line"><span class="info-label">التاريخ</span><span class="info-value">${new Date(invoiceData.invoice_date).toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' })}</span></div>
      <div class="info-line"><span class="info-label">المخزن</span><span class="info-value">${invoiceData.warehouse_name || '-'}</span></div>
      ${invoiceData.payment_method ? `<div class="info-line"><span class="info-label">طريقة الدفع</span><span class="info-value">${invoiceData.payment_method === 'cash' ? 'نقدي' : invoiceData.payment_method === 'bank' ? 'بنكي' : invoiceData.payment_method}</span></div>` : ''}
    </div>
    <div class="info-box">
      <div class="info-box-title">${partyTitle}</div>
      <div class="info-line"><span class="info-label">الاسم</span><span class="info-value">${partyName}</span></div>
      ${partyPhone !== '-' ? `<div class="info-line"><span class="info-label">الهاتف</span><span class="info-value">${partyPhone}</span></div>` : ''}
      ${partyAddr && partyAddr !== '-' ? `<div class="info-line"><span class="info-label">العنوان</span><span class="info-value">${partyAddr}</span></div>` : ''}
      ${partyTax ? `<div class="info-line"><span class="info-label">الرقم الضريبي</span><span class="info-value">${partyTax}</span></div>` : ''}
    </div>
  </div>

  <!-- جدول الأصناف -->
  <table class="items-table">
    <thead>
      <tr>
        <th class="center" style="width:36px">#</th>
        <th class="center" style="width:80px">الكود</th>
        <th>اسم الصنف</th>
        <th class="center" style="width:55px">الوحدة</th>
        <th class="center" style="width:65px">الكمية</th>
        <th class="center" style="width:80px">سعر الوحدة</th>
        <th class="center" style="width:55px">الخصم</th>
        <th class="center" style="width:65px">الضريبة</th>
        <th class="center" style="width:85px">الإجمالي (${currency})</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHTML}
    </tbody>
  </table>

  <!-- الإجماليات -->
  <div class="totals-section">
    <div class="totals-box">
      <div class="total-row">
        <span class="total-label">المجموع الفرعي</span>
        <span class="total-value">${fmt(subtotal)} ${currency}</span>
      </div>
      ${discount > 0 ? `
      <div class="total-row">
        <span class="total-label">إجمالي الخصم</span>
        <span class="total-value" style="color:#dc2626">- ${fmt(discount)} ${currency}</span>
      </div>` : ''}
      ${tax > 0 ? `
      <div class="total-row">
        <span class="total-label">إجمالي الضريبة</span>
        <span class="total-value">${fmt(tax)} ${currency}</span>
      </div>` : ''}
      <div class="total-row total-grand">
        <span class="total-label">الإجمالي النهائي</span>
        <span class="total-value">${fmt(total)} ${currency}</span>
      </div>
      ${paidAmount > 0 ? `
      <div class="total-row total-paid">
        <span class="total-label">المدفوع</span>
        <span class="total-value" style="color:#166534">${fmt(paidAmount)} ${currency}</span>
      </div>` : ''}
      ${remaining > 0 ? `
      <div class="total-row total-remaining">
        <span class="total-label">المتبقي</span>
        <span class="total-value">${fmt(remaining)} ${currency}</span>
      </div>` : ''}
    </div>
  </div>

  ${invoiceData.notes ? `
  <div class="notes-section">
    <div class="notes-label">ملاحظات:</div>
    <div>${invoiceData.notes}</div>
  </div>` : ''}

  <!-- توقيعات -->
  <div class="signatures">
    <div class="sig-box">المستلم</div>
    <div class="sig-box">المحاسب</div>
    <div class="sig-box">المدير</div>
  </div>

  <!-- التذييل -->
  <div class="footer">
    <span class="footer-brand">${companyName}</span> &nbsp;|&nbsp;
    طُبع بتاريخ ${new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' })} الساعة ${new Date().toLocaleTimeString('ar-EG')}
  </div>

</div>
<script>window.onload = function() { window.print(); }</script>
</body>
</html>`);

  printWindow.document.close();
}