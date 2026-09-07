const fs = require('fs');
const files = [
  'src/app/inventory/page.tsx',
  'src/app/purchase-returns/page.tsx',
  'src/app/sales-returns/page.tsx'
];

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace(
    /setWarehouses\(data\);/g, 
    'setWarehouses(data.success ? data.data : (Array.isArray(data) ? data : []));'
  );
  fs.writeFileSync(file, content);
});
