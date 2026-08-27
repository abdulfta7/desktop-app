export function exportToCSV(data: any[], filename: string, headers: string[]) {
  try {
    // إنشاء محتوى CSV
    const csvContent = [
      headers.join(','),
      ...data.map(row => 
        headers.map(header => {
          const value = row[header] !== undefined ? row[header] : '';
          // التعامل مع القيم التي تحتوي على فواصل أو علامات اقتباس
          const stringValue = String(value);
          if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
            return `"${stringValue.replace(/"/g, '""')}"`;
          }
          return stringValue;
        }).join(',')
      )
    ].join('\n');

    // إضافة BOM للدعم العربي
    const BOM = '\uFEFF';
    const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
    
    // إنشاء رابط تحميل
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${filename}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    // تنظيف URL
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Error exporting to CSV:', error);
    throw error;
  }
}

export function exportToExcel(data: any[], filename: string, headers: string[]) {
  try {
    // إنشاء جدول HTML
    let tableHTML = '<table>';
    
    // إضافة الرؤوس
    tableHTML += '<thead><tr>';
    headers.forEach(header => {
      tableHTML += `<th>${header}</th>`;
    });
    tableHTML += '</tr></thead>';
    
    // إضافة البيانات
    tableHTML += '<tbody>';
    data.forEach(row => {
      tableHTML += '<tr>';
      headers.forEach(header => {
        const value = row[header] !== undefined ? row[header] : '';
        tableHTML += `<td>${value}</td>`;
      });
      tableHTML += '</tr>';
    });
    tableHTML += '</tbody></table>';
    
    // إنشاء HTML كامل
    const htmlContent = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="utf-8">
        <style>
          table {
            border-collapse: collapse;
            border: 1px solid #ddd;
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
        </style>
      </head>
      <body dir="rtl">
        ${tableHTML}
      </body>
      </html>
    `;
    
    // إنشاء Blob ونوع MIME الخاص بـ Excel
    const blob = new Blob([htmlContent], { 
      type: 'application/vnd.ms-excel' 
    });
    
    // إنشاء رابط تحميل
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${filename}.xls`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    // تنظيف URL
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Error exporting to Excel:', error);
    throw error;
  }
}

export function exportTableToPDF(tableId: string, filename: string) {
  try {
    const element = document.getElementById(tableId);
    if (!element) {
      console.error(`Element with id ${tableId} not found`);
      return;
    }

    // استخدام window.print() مع تنسيقات خاصة للتصدير
    const originalContent = document.body.innerHTML;
    
    // إنشاء محتوى مخصص للطباعة
    const printContent = `
      <html dir="rtl">
      <head>
        <meta charset="UTF-8">
        <title>${filename}</title>
        <style>
          @media print {
            body {
              font-family: Arial, sans-serif;
              direction: rtl;
              margin: 0;
              padding: 20px;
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
            .no-print {
              display: none !important;
            }
            @page {
              margin: 20mm;
            }
          }
        </style>
      </head>
      <body>
        <h1>${filename}</h1>
        ${element.outerHTML}
        <p style="text-align: center; margin-top: 20px; font-size: 12px; color: #666;">
          تم التصدير بواسطة نظام الإدارة والمحاسبة - ${new Date().toLocaleDateString('ar-EG')}
        </p>
      </body>
      </html>
    `;

    // فتح نافذة جديدة للمحتوى
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(printContent);
      printWindow.document.close();
      
      // طباعة بعد تحميل المحتوى
      setTimeout(() => {
        printWindow.print();
      }, 250);
    }
  } catch (error) {
    console.error('Error exporting to PDF:', error);
    throw error;
  }
}

export function exportInvoiceToPDF(invoiceData: any, type: 'sales' | 'purchase', filename: string) {
  try {
    const isSales = type === 'sales';
    const title = isSales ? 'فاتورة بيع' : 'فاتورة شراء';
    
    const partyInfo = isSales 
      ? `
        <div style="margin: 20px 0; padding: 15px; background-color: #f9f9f9; border-radius: 8px;">
          <h3 style="margin: 0 0 10px 0; font-size: 16px; color: #333;">بيانات العميل</h3>
          <p style="margin: 5px 0; font-size: 14px; color: #666;"><strong>الاسم:</strong> ${invoiceData.customer_name || '-'}</p>
          <p style="margin: 5px 0; font-size: 14px; color: #666;"><strong>العنوان:</strong> ${invoiceData.customer_address || '-'}</p>
          <p style="margin: 5px 0; font-size: 14px; color: #666;"><strong>الهاتف:</strong> ${invoiceData.customer_phone || '-'}</p>
        </div>
      `
      : `
        <div style="margin: 20px 0; padding: 15px; background-color: #f9f9f9; border-radius: 8px;">
          <h3 style="margin: 0 0 10px 0; font-size: 16px; color: #333;">بيانات المورد</h3>
          <p style="margin: 5px 0; font-size: 14px; color: #666;"><strong>الاسم:</strong> ${invoiceData.supplier_name || '-'}</p>
          <p style="margin: 5px 0; font-size: 14px; color: #666;"><strong>العنوان:</strong> ${invoiceData.supplier_address || '-'}</p>
          <p style="margin: 5px 0; font-size: 14px; color: #666;"><strong>الهاتف:</strong> ${invoiceData.supplier_phone || '-'}</p>
        </div>
      `;

    const itemsRows = invoiceData.items?.map((item: any) => `
      <tr>
        <td style="border: 1px solid #ddd; padding: 12px; text-align: right; font-size: 13px;">${item.product_code || '-'}</td>
        <td style="border: 1px solid #ddd; padding: 12px; text-align: right; font-size: 13px;">${item.product_name || '-'}</td>
        <td style="border: 1px solid #ddd; padding: 12px; text-align: right; font-size: 13px;">${item.quantity || 0}</td>
        <td style="border: 1px solid #ddd; padding: 12px; text-align: right; font-size: 13px;">${item.unit_price || 0}</td>
        <td style="border: 1px solid #ddd; padding: 12px; text-align: right; font-size: 13px;">${item.discount || 0}</td>
        <td style="border: 1px solid #ddd; padding: 12px; text-align: right; font-size: 13px;">${item.tax_rate || 0}%</td>
        <td style="border: 1px solid #ddd; padding: 12px; text-align: right; font-size: 13px;">${item.subtotal || 0}</td>
      </tr>
    `).join('') || '';

    const htmlContent = `
      <html dir="rtl">
      <head>
        <meta charset="UTF-8">
        <title>${title}</title>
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
            <p>تم التصدير بواسطة نظام الإدارة والمحاسبة</p>
            <p>${new Date().toLocaleString('ar-EG')}</p>
          </div>
        </div>
      </body>
      </html>
    `;

    // فتح نافذة جديدة للمحتوى
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(htmlContent);
      printWindow.document.close();
      
      // طباعة بعد تحميل المحتوى
      setTimeout(() => {
        printWindow.print();
      }, 250);
    }
  } catch (error) {
    console.error('Error exporting invoice to PDF:', error);
    throw error;
  }
}