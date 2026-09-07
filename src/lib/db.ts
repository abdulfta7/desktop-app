// طبقة توافق - كل الـ API routes القديمة بتستورد منهنا
// دلوقتي كل الدوال بتستخدم getDatabase() مباشراً بدون async مشاكل

import {
  getDatabase,
  query as sqliteQuery,
  queryOne,
  execute as sqliteExecute,
  closeDatabase,
} from './db-sqlite';

export { queryOne, closeDatabase, getDatabase };

// query - بتشتغل sync داخلياً لكن بترجع Promise للتوافق مع الكود القديم
export async function query<T = any>(text: string, params?: any[]): Promise<T[]> {
  return sqliteQuery<T>(text, params || []);
}

// execute - sync مباشر
export function execute(sql: string, params?: any[]) {
  return sqliteExecute(sql, params || []);
}

// transaction - بتشتغل sync (better-sqlite3 لا يدعم async transactions)
// الـ callback يجب أن يكون sync - لو في كود قديم بيستخدم async callback هيشتغل بس بدون transaction safety
export function transaction<T>(callback: () => T): T {
  return getDatabase().transaction(callback)();
}
