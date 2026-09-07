'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import { TableSkeleton } from '@/components/ui/skeleton';
import { Layout } from '@/components/layout/layout';
import { useToast } from '@/components/ui/toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Users, Plus, Edit, Trash2, Search, Shield, X, User } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AppUser {
  id: number; username: string; full_name: string;
  email: string; phone: string; role: string; is_active: boolean;
}

const emptyForm = () => ({ username: '', password: '', full_name: '', email: '', phone: '', role: 'user' });

export default function UsersPage() {
  const { success, error: toastError } = useToast();
  const [users, setUsers] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [selected, setSelected] = useState<AppUser | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm());

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch('/api/users');
      const d = await r.json();
      if (d.success) setUsers(d.data);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = users.filter(u =>
    u.full_name.toLowerCase().includes(search.toLowerCase()) ||
    u.username.toLowerCase().includes(search.toLowerCase()) ||
    u.email?.toLowerCase().includes(search.toLowerCase())
  );

  function openAdd() { setSelected(null); setForm(emptyForm()); setShowModal(true); }
  function openEdit(u: AppUser) {
    setSelected(u);
    setForm({ username: u.username, password: '', full_name: u.full_name, email: u.email || '', phone: u.phone || '', role: u.role });
    setShowModal(true);
  }

  async function handleDelete(id: number) {
    if (!confirm('هل تريد حذف هذا المستخدم؟')) return;
    const r = await fetch(`/api/users/${id}`, { method: 'DELETE' });
    const d = await r.json();
    if (d.success) { load(); success('تم الحذف', ''); }
    else toastError('خطأ', d.error);
  }

  async function handleSave() {
    if (!form.full_name || (!selected && !form.password)) { toastError('خطأ', 'الاسم وكلمة المرور مطلوبان'); return; }
    setSaving(true);
    try {
      const url = selected ? `/api/users/${selected.id}` : '/api/users';
      const payload = selected ? { ...form, password: form.password || undefined } : form;
      const r = await fetch(url, { method: selected ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const d = await r.json();
      if (d.success) { setShowModal(false); load(); success(selected ? 'تم التحديث' : 'تم الإضافة', ''); }
      else toastError('خطأ', d.error || 'حدث خطأ');
    } finally { setSaving(false); }
  }

  return (
    <Layout>
      <div className="space-y-5 animate-fade-up">
        <PageHeader
          title="إدارة المستخدمين"
          description="صلاحيات ودخول مستخدمي النظام"
          icon={<Users className="w-5 h-5 text-blue-600" />}
          iconBg="bg-blue-100"
          actions={<Button onClick={openAdd}><Plus className="w-4 h-4" /> مستخدم جديد</Button>}
        />

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {[
            { label: 'إجمالي المستخدمين', value: users.length, color: 'text-slate-700', bg: 'bg-slate-50' },
            { label: 'نشطون', value: users.filter(u => u.is_active).length, color: 'text-emerald-700', bg: 'bg-emerald-50' },
            { label: 'مدراء', value: users.filter(u => u.role === 'admin').length, color: 'text-blue-700', bg: 'bg-blue-50' },
          ].map((s, i) => (
            <div key={i} className={cn('rounded-2xl p-4 border border-slate-100 shadow-xs text-center', s.bg)}>
              <p className={cn('text-2xl font-bold', s.color)}>{s.value}</p>
              <p className="text-xs text-slate-500 mt-1 font-medium">{s.label}</p>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-50">
            <div className="relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              <input placeholder="بحث بالاسم أو اسم المستخدم..." value={search} onChange={e => setSearch(e.target.value)}
                className="h-9 pr-9 pl-4 w-64 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/15 focus:bg-white transition-all" />
            </div>
          </div>

          {loading ? <TableSkeleton rows={4} cols={7} /> : (
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead><tr><th>المستخدم</th><th>الاسم الكامل</th><th>البريد</th><th>الهاتف</th><th>الدور</th><th>الحالة</th><th className="text-center">إجراءات</th></tr></thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr><td colSpan={7}><div className="empty-state py-12"><div className="empty-state-icon"><Users className="w-6 h-6" /></div><p className="text-sm font-semibold text-slate-600">لا يوجد مستخدمون</p></div></td></tr>
                  ) : filtered.map(u => (
                    <tr key={u.id}>
                      <td>
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-xs font-bold shrink-0">
                            {u.full_name?.[0] || u.username?.[0] || 'U'}
                          </div>
                          <span className="font-mono text-sm text-slate-600">{u.username}</span>
                        </div>
                      </td>
                      <td className="font-semibold text-slate-800">{u.full_name}</td>
                      <td className="text-slate-500 text-sm">{u.email || '—'}</td>
                      <td className="text-slate-500 text-sm" dir="ltr">{u.phone || '—'}</td>
                      <td>
                        <div className="flex items-center gap-1.5">
                          <Shield className={cn('w-3.5 h-3.5', u.role === 'admin' ? 'text-blue-500' : 'text-slate-400')} />
                          <span className="text-sm text-slate-600">{u.role === 'admin' ? 'مدير النظام' : 'مستخدم'}</span>
                        </div>
                      </td>
                      <td><Badge variant={u.is_active ? 'success' : 'danger'} dot>{u.is_active ? 'نشط' : 'غير نشط'}</Badge></td>
                      <td>
                        <div className="flex items-center justify-center gap-1">
                          <Button variant="ghost" size="icon-sm" onClick={() => openEdit(u)}><Edit className="w-3.5 h-3.5 text-amber-500" /></Button>
                          {u.username !== 'admin' && <Button variant="ghost-destructive" size="icon-sm" onClick={() => handleDelete(u.id)}><Trash2 className="w-3.5 h-3.5" /></Button>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal-panel max-w-md">
            <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-l from-blue-600 to-blue-500 text-white">
              <h2 className="font-bold text-lg flex items-center gap-2"><User className="w-5 h-5" />{selected ? 'تعديل المستخدم' : 'مستخدم جديد'}</h2>
              <button onClick={() => setShowModal(false)} className="text-white/70 hover:text-white hover:bg-white/10 rounded-lg p-1.5 transition-colors"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6 bg-slate-50 space-y-4">
              <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">اسم المستخدم *</label><Input value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} className="bg-white" disabled={!!selected} dir="ltr" /></div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600">كلمة المرور {selected && <span className="text-slate-400 font-normal">(فارغ = بدون تغيير)</span>}</label>
                <Input type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} className="bg-white" placeholder={selected ? 'اتركه فارغاً للإبقاء' : 'كلمة المرور *'} dir="ltr" />
              </div>
              <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">الاسم الكامل *</label><Input value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} className="bg-white" /></div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">البريد</label><Input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="bg-white" dir="ltr" /></div>
                <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">الهاتف</label><Input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} className="bg-white" dir="ltr" /></div>
              </div>
              <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">الدور</label>
                <Select value={form.role} onValueChange={v => setForm({ ...form, role: v })}>
                  <SelectTrigger className="bg-white h-9 rounded-xl border-slate-200 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="user">مستخدم</SelectItem>
                    <SelectItem value="admin">مدير النظام</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-slate-100 bg-white">
              <Button variant="outline" onClick={() => setShowModal(false)}>إلغاء</Button>
              <Button onClick={handleSave} loading={saving}>{selected ? 'تحديث' : 'إضافة'}</Button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
