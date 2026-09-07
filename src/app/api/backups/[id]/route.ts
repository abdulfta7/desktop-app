import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db-sqlite';
import fs from 'fs';

// DELETE /api/backups/[id] - حذف نسخة احتياطية
export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const db = getDatabase();
    const backup = db.prepare('SELECT * FROM backups WHERE id = ?').get(params.id) as any;
    if (!backup) return NextResponse.json({ success: false, error: 'النسخة الاحتياطية غير موجودة' }, { status: 404 });

    // حذف الملف إن وُجد
    if (backup.backup_path && fs.existsSync(backup.backup_path)) {
      try { fs.unlinkSync(backup.backup_path); } catch { /* تجاهل خطأ حذف الملف */ }
    }

    db.prepare('DELETE FROM backups WHERE id = ?').run(params.id);
    return NextResponse.json({ success: true, message: 'تم حذف النسخة الاحتياطية بنجاح' });
  } catch (error) {
    console.error('Error deleting backup:', error);
    return NextResponse.json({ success: false, error: 'حدث خطأ في الحذف' }, { status: 500 });
  }
}
