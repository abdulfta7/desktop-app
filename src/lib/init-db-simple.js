const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/accounting_system',
});

async function initializeDatabase() {
  try {
    console.log('بدء تهيئة قاعدة البيانات...');
    
    // قراءة ملف المخطط / Read schema file
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schemaSQL = fs.readFileSync(schemaPath, 'utf8');
    
    // تنفيذ المخطط / Execute schema
    await pool.query(schemaSQL);
    console.log('تم إنشاء جداول قاعدة البيانات بنجاح');
    
    // قراءة ملف البيانات الأولية / Read seed data file
    const seedPath = path.join(__dirname, 'seed-data.sql');
    const seedSQL = fs.readFileSync(seedPath, 'utf8');
    
    // تنفيذ البيانات الأولية / Execute seed data
    await pool.query(seedSQL);
    console.log('تم إدخال البيانات الأولية بنجاح');
    
    console.log('تم تهيئة قاعدة البيانات بنجاح!');
    
    await pool.end();
  } catch (error) {
    console.error('خطأ في تهيئة قاعدة البيانات:', error);
    await pool.end();
    process.exit(1);
  }
}

initializeDatabase()
  .then(() => {
    console.log('تمت العملية بنجاح');
    process.exit(0);
  })
  .catch((error) => {
    console.error('فشلت العملية:', error);
    process.exit(1);
  });