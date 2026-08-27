const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

function initializeDatabase() {
  try {
    console.log('بدء تهيئة قاعدة البيانات SQLite...');
    
    // تحديد مسار قاعدة البيانات
    const projectRoot = process.cwd();
    const dataDir = path.join(projectRoot, 'data');
    
    // إنشاء مجلد البيانات إذا لم يكن موجوداً
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
      console.log('تم إنشاء مجلد البيانات:', dataDir);
    }
    
    const dbPath = path.join(dataDir, 'accounting_system.db');
    console.log('مسار قاعدة البيانات:', dbPath);
    
    // إنشاء أو فتح قاعدة البيانات
    const db = new Database(dbPath);
    
    // تفعيل قيود المفاتيح الأجنبية
    db.pragma('foreign_keys = ON');
    
    // تفعيل WAL mode للأداء الأفضل
    db.pragma('journal_mode = WAL');
    
    console.log('تم الاتصال بقاعدة البيانات بنجاح');
    
    // قراءة ملف المخطط / Read schema file
    const schemaPath = path.join(__dirname, 'schema-sqlite.sql');
    const schemaSQL = fs.readFileSync(schemaPath, 'utf8');
    
    console.log('بدء تنفيذ المخطط...');
    // تنفيذ المخطط / Execute schema
    db.exec(schemaSQL);
    console.log('تم إنشاء جداول قاعدة البيانات بنجاح');
    
    // قراءة ملف البيانات الأولية / Read seed data file
    const seedPath = path.join(__dirname, 'seed-data-sqlite.sql');
    const seedSQL = fs.readFileSync(seedPath, 'utf8');
    
    console.log('بدء إدخال البيانات الأولية...');
    // تنفيذ البيانات الأولية / Execute seed data
    db.exec(seedSQL);
    console.log('تم إدخال البيانات الأولية بنجاح');
    
    // إغلاق قاعدة البيانات
    db.close();
    
    console.log('تم تهيئة قاعدة البيانات بنجاح!');
    console.log('مسار قاعدة البيانات:', dbPath);
    
  } catch (error) {
    console.error('خطأ في تهيئة قاعدة البيانات:', error);
    process.exit(1);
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

module.exports = { initializeDatabase };