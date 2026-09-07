import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';
import fs from 'fs';
import path from 'path';

// GET /api/backups - قائمة النسخ الاحتياطية
export async function GET() {
  try {
    const db = getDatabase();
    const backups = db.prepare(`
      SELECT b.*, u.full_name AS created_by_name
      FROM backups b
      LEFT JOIN users u ON b.created_by = u.id
      ORDER BY b.created_at DESC
    `).all();
    return NextResponse.json({ success: true, data: backups });
  } catch (error) {
    console.error('Error fetching backups:', error);
    return NextResponse.json({ success: false, error: 'حدث خطأ في جلب النسخ الاحتياطية' }, { status: 500 });
  }
}

// POST /api/backups - إنشاء نسخة احتياطية جديدة
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const backup_type = body.backup_type || 'full';

    const db = getDatabase();

    // مسار قاعدة البيانات الأصلية
    const projectRoot = process.cwd();
    const sourceDbPath = path.join(projectRoot, 'data', 'accounting_system.db');

    // مسار مجلد النسخ الاحتياطية
    const backupDir = path.join(projectRoot, 'data', 'backups');
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }

    // اسم الملف بالتاريخ والوقت
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').split('T').join('_').split('Z')[0];
    const backupFileName = `backup_${backup_type}_${timestamp}.db`;
    const backupPath = path.join(backupDir, backupFileName);

    // نسخ ملف قاعدة البيانات
    if (!fs.existsSync(sourceDbPath)) {
      return NextResponse.json({ success: false, error: 'ملف قاعدة البيانات غير موجود' }, { status: 404 });
    }

    fs.copyFileSync(sourceDbPath, backupPath);
    const stats = fs.statSync(backupPath);
    const fileSizeKB = Math.round(stats.size / 1024);

    // تسجيل النسخة في قاعدة البيانات
    const result = db.prepare(`
      INSERT INTO backups (backup_name, backup_path, file_size, backup_type, created_by)
      VALUES (?, ?, ?, ?, 1)
    `).run(backupFileName, backupPath, fileSizeKB, backup_type);

    const backup = db.prepare('SELECT * FROM backups WHERE id = ?').get(result.lastInsertRowid);

    return NextResponse.json({
      success: true,
      message: 'تم إنشاء النسخة الاحتياطية بنجاح',
      data: backup,
    }, { status: 201 });
  } catch (error) {
    console.error('Error creating backup:', error);
    return NextResponse.json({ success: false, error: 'حدث خطأ في إنشاء النسخة الاحتياطية: ' + (error as Error).message }, { status: 500 });
  }
}
