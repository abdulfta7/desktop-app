export interface PrintOptions {
  title: string;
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
  
  const printWindow = window.open('', '_blank');
  if (!printWindow) return;

  const styles = `
    <style>
      @media print {
        body {
          font-family: Arial, sans-serif;
          direction: rtl;
          margin: 0;
          padding: 20px;
        }
        .invoice-container {
          max-width: 800px;
          margin: 0 auto;
        }
        .invoice-header {
          text-align: center;
          margin-bottom: 30px;
          padding-bottom: 20px;
          border-bottom: 3px solid #333;
        }
        .invoice-header h1 {
          margin: 0;
          font-size: 28px;
          color: #333;
        }
        .invoice-number {
          font-size: 18px;
          color: #666;
          margin-top: 10px;
        }
        .invoice-date {
          font-size: 16px;
          color: #999;
          margin-top: 5px;
        }
        .invoice-info {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 20px;
          margin: 20px 0;
        }
        .info-section {
          padding: 15px;
          background-color: #f9f9f9;
          border-radius: 8px;
        }
        .info-section h3 {
          margin: 0 0 10px 0;
          font-size: 16px;
          color: #333;
        }
        .info-section p {
          margin: 5px 0;
          font-size: 14px;
          color: #666;
        }
        .invoice-table {
          width: 100%;
          border-collapse: collapse;
          margin: 20px 0;
        }
        .invoice-table th,
        .invoice-table td {
          border: 1px solid #ddd;
          padding: 12px;
          text-align: right;
        }
        .invoice-table th {
          background-color: #f5f5f5;
          font-weight: bold;
          font-size: 14px;
        }
        .invoice-table td {
          font-size: 13px;
        }
        .invoice-totals {
          margin-top: 20px;
          width: 300px;
          margin-left: auto;
        }
        .total-row {
          display: flex;
          justify-content: space-between;
          padding: 8px 0;
          border-bottom: 1px solid #eee;
        }
        .total-row.grand-total {
          border-top: 2px solid #333;
          border-bottom: none;
          font-weight: bold;
          font-size: 18px;
          margin-top: 10px;
          padding-top: 15px;
        }
        .invoice-footer {
          margin-top: 30px;
          padding-top: 20px;
          border-top: 1px solid #ccc;
          text-align: center;
          font-size: 12px;
          color: #666;
        }
        @page {
          margin: 15mm;
        }
      }
    </style>
  `;

  const partyInfo = isSales 
    ? `
      <div class="info-section">
        <h3>بيانات العميل</h3>
        <p><strong>الاسم:</strong> ${invoiceData.customer_name || '-'}</p>
        <p><strong>العنوان:</strong> ${invoiceData.customer_address || '-'}</p>
        <p><strong>الهاتف:</strong> ${invoiceData.customer_phone || '-'}</p>
      </div>
    `
    : `
      <div class="info-section">
        <h3>بيانات المورد</h3>
        <p><strong>الاسم:</strong> ${invoiceData.supplier_name || '-'}</p>
        <p><strong>العنوان:</strong> ${invoiceData.supplier_address || '-'}</p>
        <p><strong>الهاتف:</strong> ${invoiceData.supplier_phone || '-'}</p>
      </div>
    `;

  const itemsRows = invoiceData.items?.map((item: any) => `
    <tr>
      <td>${item.product_code || '-'}</td>
      <td>${item.product_name || '-'}</td>
      <td>${item.quantity || 0}</td>
      <td>${item.unit_price || 0}</td>
      <td>${item.discount || 0}</td>
      <td>${item.tax_rate || 0}%</td>
      <td>${item.subtotal || 0}</td>
    </tr>
  `).join('') || '';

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
      <div class="invoice-container">
        <div class="invoice-header">
          <h1>${title}</h1>
          <div class="invoice-number">رقم الفاتورة: ${invoiceData.invoice_number || invoiceData.id}</div>
          <div class="invoice-date">التاريخ: ${new Date(invoiceData.invoice_date).toLocaleDateString('ar-EG')}</div>
        </div>

        <div class="invoice-info">
          <div class="info-section">
            <h3>معلومات الفاتورة</h3>
            <p><strong>رقم الفاتورة:</strong> ${invoiceData.invoice_number || invoiceData.id}</p>
            <p><strong>التاريخ:</strong> ${new Date(invoiceData.invoice_date).toLocaleDateString('ar-EG')}</p>
            <p><strong>طريقة الدفع:</strong> ${invoiceData.payment_method || '-'}</p>
            <p><strong>الحالة:</strong> ${invoiceData.status === 'posted' ? 'مرحلة' : 'غير مرحلة'}</p>
          </div>
          ${partyInfo}
        </div>

        <table class="invoice-table">
          <thead>
            <tr>
              <th>كود الصنف</th>
              <th>اسم الصنف</th>
              <th>الكمية</th>
              <th>سعر الوحدة</th>
              <th>الخصم</th>
              <th>الضريبة</th>
              <th>الإجمالي</th>
            </tr>
          </thead>
          <tbody>
            ${itemsRows}
          </tbody>
        </table>

        <div class="invoice-totals">
          <div class="total-row">
            <span>المجموع قبل الخصم:</span>
            <span>${invoiceData.subtotal || 0}</span>
          </div>
          <div class="total-row">
            <span>إجمالي الخصم:</span>
            <span>${invoiceData.total_discount || 0}</span>
          </div>
          <div class="total-row">
            <span>إجمالي الضريبة:</span>
            <span>${invoiceData.total_tax || 0}</span>
          </div>
          <div class="total-row grand-total">
            <span>الإجمالي النهائي:</span>
            <span>${invoiceData.total_amount || 0}</span>
          </div>
        </div>

        <div class="invoice-footer">
          <p>الملاحظات: ${invoiceData.notes || '-'}</p>
          <p>تمت الطباعة بواسطة نظام الإدارة والمحاسبة</p>
          <p>${new Date().toLocaleString('ar-EG')}</p>
        </div>
      </div>
    </body>
    </html>
  `);

  printWindow.document.close();
  
  setTimeout(() => {
    printWindow.print();
  }, 250);
}