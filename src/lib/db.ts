// استيراد قاعدة بيانات SQLite
import { query as sqliteQuery, queryOne, execute, transaction as sqliteTransaction, closeDatabase } from './db-sqlite';

// تصدير الدوال لتوافق الكود القديم
export { queryOne, execute, closeDatabase };

export async function query<T = any>(text: string, params?: any[]): Promise<T[]> {
  return sqliteQuery<T>(text, params || []);
}

export async function transaction<T>(callback: () => Promise<T>): Promise<T> {
  return sqliteTransaction(callback);
}