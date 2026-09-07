'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/page-header';
import { TableSkeleton } from '@/components/ui/skeleton';
import { Layout } from '@/components/layout/layout';
import { useToast } from '@/components/ui/toast';
import { HardDrive, Plus, Trash2, RefreshCw, Download, Shield, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Backup {
  id: number;
  backup_name: string;
  backup_path: string | null;
  file_size: number | null;
  backup_type: string;
  created_by: number | null;
  created_by_name: string | null;
  created_at: string;
}

const TYPE_MAP: Record<string, { label: string; color: string; bg: string }> = {
  full:        { label: 'نسخة كاملة',     color: 'text-blue-700',   bg: 'bg-blue-50' },
  incremental: { label: 'نسخة تزايدية',   color: 'text-violet-700', bg: 'bg-violet-50' },
};

function fmtSize(kb: number | null) {
  if (!kb) return '—';
  if (kb < 1024) return `${kb} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

export default function BackupsPage() {
  const { success, error: toastError } = useToast();
  const [backups, setBackups] = useState<Backup[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [backupType, setBackupType] = useState<'full' | 'incremental'>('full');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch('/api/backups');
      const d = await r.json();
      if (d.success) setBackups(d.data);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function handleCreate() {
    if (!confirm(`هل تريد إنشاء ${TYPE_MAP[backupType].label} الآن؟`)) return;
    setCreating(true);
    try {
      const r = await fetch('/api/backups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ backup_type: backupType }),
      });
      const d = await r.json();
      if (d.success) { load(); success('تم إنشاء النسخة الاحتياطية', d.message); }
      else toastError('خطأ', d.error || 'حدث خطأ في إنشاء النسخة');
    } finally { setCreating(false); }
  }

  async function handleDelete(id: number, name: string) {
    if (!confirm(`هل تريد حذف النسخة الاحتياطية "${name}"؟ لا يمكن التراجع عن هذا.`)) return;
    const r = await fetch(`/api/backups/${id}`, { method: 'DELETE' });
    const d = await r.json();
    if (d.success) { load(); success('تم الحذف', 'تم حذف النسخة الاحتياطية'); }
    else toastError('خطأ', d.error);
  }

  const totalSize = backups.reduce((s, b) => s + (b.file_size || 0), 0);

  return (
    <Layout>
      <div className="space-y-5 animate-fade-up">
        <PageHeader
          title="النسخ الاحتياطية"
          description="إدارة النسخ الاحتياطية لقاعدة البيانات"
          icon={<HardDrive className="w-5 h-5 text-slate-600" />}
          iconBg="bg-slate-100"
          actions={
            <div className="flex items-center gap-2">
              <select
                value={backupType}
                onChange={e => setBackupType(e.target.value as 'full' | 'incremental')}
                className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/15"
              >
                <option value="full">نسخة كاملة</option>
                <option value="incremental">نسخة تزايدية</option>
              </select>
              <Button onClick={handleCreate} loading={creating}>
                <Plus className="w-4 h-4" /> إنشاء نسخة احتياطية
              </Button>
              <Button variant="outline" onClick={load}>
                <RefreshCw className="w-4 h-4" />
              </Button>
            </div>
          }
        />

        {/* إحصائيات */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {[
            { label: 'إجمالي النسخ',    value: backups.length,                                         color: 'text-slate-700',  bg: 'bg-slate-50' },
            { label: 'نسخ كاملة',       value: backups.filter(b => b.backup_type === 'full').length,   color: 'text-blue-700',   bg: 'bg-blue-50' },
            { label: 'الحجم الكلي',     value: fmtSize(totalSize),                                     color: 'text-violet-700', bg: 'bg-violet-50' },
          ].map((s, i) => (
            <div key={i} className={cn('rounded-2xl p-4 border border-slate-100 shadow-xs text-center', s.bg)}>
              <p className={cn('text-2xl font-bold', s.color)}>{s.value}</p>
              <p className="text-xs text-slate-500 mt-1 font-medium">{s.label}</p>
            </div>
          ))}
        </div>

        {/* تنبيه مهم */}
        <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-2xl p-4">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-amber-800">تنبيه مهم</p>
            <p className="text-xs text-amber-600 mt-0.5">
              يُنصح بإنشاء نسخة احتياطية يومياً على الأقل، وحفظها في مكان آمن خارج الجهاز. النسخ الاحتياطية تُخزَّن في مجلد <code className="bg-amber-100 px-1 py-0.5 rounded font-mono text-[11px]">data/backups</code>
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-50">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-slate-400" />
              <h3 className="font-semibold text-slate-700">النسخ الاحتياطية المحفوظة</h3>
            </div>
            <span className="text-xs text-slate-400">{backups.length} نسخة</span>
          </div>

          {loading ? <TableSkeleton rows={4} cols={5} /> : (
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>اسم النسخة</th>
                    <th>النوع</th>
                    <th>الحجم</th>
                    <th>أنشئت بواسطة</th>
                    <th>تاريخ الإنشاء</th>
                    <th className="text-center">إجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {backups.length === 0 ? (
                    <tr><td colSpan={6}>
                      <div className="empty-state py-12">
                        <div className="empty-state-icon"><HardDrive className="w-6 h-6" /></div>
                        <p className="text-sm font-semibold text-slate-600">لا توجد نسخ احتياطية</p>
                        <p className="text-xs text-slate-400 mt-1">أنشئ نسخة احتياطية الآن لحماية بياناتك</p>
                      </div>
                    </td></tr>
                  ) : backups.map(b => {
                    const typeInfo = TYPE_MAP[b.backup_type] || { label: b.backup_type, color: 'text-slate-600', bg: 'bg-slate-50' };
                    return (
                      <tr key={b.id}>
                        <td>
                          <div className="flex items-center gap-2">
                            <HardDrive className="w-4 h-4 text-slate-400 shrink-0" />
                            <span className="font-mono text-xs text-slate-700">{b.backup_name}</span>
                          </div>
                        </td>
                        <td>
                          <span className={cn('inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold', typeInfo.bg, typeInfo.color)}>
                            {typeInfo.label}
                          </span>
                        </td>
                        <td>
                          <span className="text-sm font-medium text-slate-700 numeric">{fmtSize(b.file_size)}</span>
                        </td>
                        <td>
                          <span className="text-sm text-slate-600">{b.created_by_name || 'النظام'}</span>
                        </td>
                        <td>
                          <p className="text-sm text-slate-700">{new Date(b.created_at).toLocaleDateString('ar-EG')}</p>
                          <p className="text-xs text-slate-400">{new Date(b.created_at).toLocaleTimeString('ar-EG')}</p>
                        </td>
                        <td>
                          <div className="flex items-center justify-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              title="تحديد المسار"
                              onClick={() => { if (b.backup_path) { navigator.clipboard?.writeText(b.backup_path); success('تم النسخ', 'تم نسخ مسار الملف'); } }}
                            >
                              <Download className="w-3.5 h-3.5 text-blue-500" />
                            </Button>
                            <Button variant="ghost-destructive" size="icon-sm" onClick={() => handleDelete(b.id, b.backup_name)}>
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
