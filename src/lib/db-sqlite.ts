import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

let db: Database.Database | null = null;

export function getDatabase(): Database.Database {
  if (!db) {
    // تحديد مسار قاعدة البيانات
    // في بيئة الإنتاج، نستخدم مجلد بيانات المستخدم
    // في بيئة التطوير، نستخدم مجلد المشروع
    let dbPath: string;
    
    // تحقق إذا كنا في بيئة Electron
    const isElectron = typeof process !== 'undefined' && process.versions && process.versions.electron;
    
    if (isElectron && process.env.NODE_ENV === 'production') {
      // استيراد electron فقط في بيئة Electron
      const { app } = require('electron');
      const userDataPath = app.getPath('userData');
      const dataDir = path.join(userDataPath, 'data');
      
      // إنشاء مجلد البيانات إذا لم يكن موجوداً
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }
      
      dbPath = path.join(dataDir, 'accounting_system.db');
    } else {
      // في بيئة التطوير أو web
      const projectRoot = process.cwd();
      const dataDir = path.join(projectRoot, 'data');
      
      // إنشاء مجلد البيانات إذا لم يكن موجوداً
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }
      
      dbPath = path.join(dataDir, 'accounting_system.db');
    }
    
    console.log('Database path:', dbPath);
    
    // إنشاء أو فتح قاعدة البيانات
    db = new Database(dbPath);
    
    // تفعيل قيود المفاتيح الأجنبية
    db.pragma('foreign_keys = ON');
    
    // تفعيل WAL mode للأداء الأفضل
    db.pragma('journal_mode = WAL');
    
    console.log('Database connected successfully');
  }
  
  return db;
}

export function query<T = any>(sql: string, params: any[] = []): T[] {
  const start = Date.now();
  try {
    const database = getDatabase();
    const stmt = database.prepare(sql);
    const result = stmt.all(...params) as T[];
    const duration = Date.now() - start;
    console.log('Executed query', { sql, duration, rows: result.length });
    return result;
  } catch (error) {
    console.error('Database query error:', error);
    throw error;
  }
}

export function queryOne<T = any>(sql: string, params: any[] = []): T | null {
  const start = Date.now();
  try {
    const database = getDatabase();
    const stmt = database.prepare(sql);
    const result = stmt.get(...params) as T | undefined;
    const duration = Date.now() - start;
    console.log('Executed query (one)', { sql, duration, found: !!result });
    return result || null;
  } catch (error) {
    console.error('Database query error:', error);
    throw error;
  }
}

export function execute(sql: string, params: any[] = []): Database.RunResult {
  const start = Date.now();
  try {
    const database = getDatabase();
    const stmt = database.prepare(sql);
    const result = stmt.run(...params);
    const duration = Date.now() - start;
    console.log('Executed statement', { sql, duration, changes: result.changes });
    return result;
  } catch (error) {
    console.error('Database execute error:', error);
    throw error;
  }
}

export function transaction<T>(callback: () => T): T {
  const database = getDatabase();
  const transaction = database.transaction(callback);
  return transaction();
}

export function closeDatabase(): void {
  if (db) {
    db.close();
    db = null;
    console.log('Database closed');
  }
}

// تصدير الدوال الحالية للتوافق مع الكود القديم
export { query as queryRaw, execute as executeRaw };