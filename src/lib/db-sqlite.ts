import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

// ─── تحديد مسار قاعدة البيانات ───────────────────────────────────────────
function getDbPath(): string {
  const isElectron =
    typeof process !== 'undefined' &&
    process.versions &&
    !!(process.versions as any).electron;

  if (isElectron && process.env.NODE_ENV === 'production') {
    const { app } = require('electron');
    const dataDir = path.join(app.getPath('userData'), 'data');
    if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
    return path.join(dataDir, 'accounting_system.db');
  }

  const dataDir = path.join(process.cwd(), 'data');
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  return path.join(dataDir, 'accounting_system.db');
}

// ─── Singleton للـ connection ─────────────────────────────────────────────
// Next.js في dev mode بيعمل Hot Reload وبيفقد الـ module cache،
// فنحفظ الـ connection في global عشان يتشارك بين كل الـ reloads.
const GLOBAL_KEY = '__better_sqlite3_db__';
declare const globalThis: any;

function openConnection(): Database.Database {
  const dbPath = getDbPath();
  const conn = new Database(dbPath, {
    // timeout قبل إطلاق SQLITE_BUSY بدل disk I/O error
    timeout: 15000,
  });

  conn.pragma('journal_mode = WAL');
  conn.pragma('foreign_keys = ON');
  conn.pragma('busy_timeout = 15000');
  conn.pragma('synchronous = NORMAL');
  conn.pragma('cache_size = -64000');   // 64 MB cache
  conn.pragma('temp_store = MEMORY');

  // WAL checkpoint تلقائي لمنع تراكم ملف WAL
  conn.pragma('wal_autocheckpoint = 1000');

  return conn;
}

export function getDatabase(): Database.Database {
  if (!globalThis[GLOBAL_KEY] || !globalThis[GLOBAL_KEY].open) {
    globalThis[GLOBAL_KEY] = openConnection();
  }
  return globalThis[GLOBAL_KEY];
}

// ─── Helper functions ─────────────────────────────────────────────────────
export function query<T = any>(sql: string, params: any[] = []): T[] {
  try {
    return getDatabase().prepare(sql).all(...params) as T[];
  } catch (error) {
    console.error('DB query error:', error);
    throw error;
  }
}

export function queryOne<T = any>(sql: string, params: any[] = []): T | null {
  try {
    return (getDatabase().prepare(sql).get(...params) as T) ?? null;
  } catch (error) {
    console.error('DB queryOne error:', error);
    throw error;
  }
}

export function execute(sql: string, params: any[] = []): Database.RunResult {
  try {
    return getDatabase().prepare(sql).run(...params);
  } catch (error) {
    console.error('DB execute error:', error);
    throw error;
  }
}

export function transaction<T>(callback: () => T): T {
  return getDatabase().transaction(callback)();
}

export function closeDatabase(): void {
  if (globalThis[GLOBAL_KEY]?.open) {
    globalThis[GLOBAL_KEY].close();
    globalThis[GLOBAL_KEY] = null;
  }
}

// للتوافق مع الكود القديم
export { query as queryRaw, execute as executeRaw };
