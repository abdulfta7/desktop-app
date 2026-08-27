import { getPool } from './db';
import * as fs from 'fs';
import * as path from 'path';

export async function initializeDatabase() {
  const pool = getPool();
  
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
    
  } catch (error) {
    console.error('خطأ في تهيئة قاعدة البيانات:', error);
    throw error;
  }
}

// تشغيل مباشر إذا تم استدعاء الملف / Run directly if file is called
if (require.main === module) {
  initializeDatabase()
    .then(() => {
      console.log('تمت العملية بنجاح');
      process.exit(0);
    })
    .catch((error) => {
      console.error('فشلت العملية:', error);
      process.exit(1);
    });
}