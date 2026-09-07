'use client';

import { useState, useEffect, useCallback } from 'react';
import { Layout } from '@/components/layout/layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import { useToast } from '@/components/ui/toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  BookOpen, Plus, Edit, Trash2, Search, ChevronDown, ChevronRight,
  Folder, FolderOpen, FileText, X
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface Account {
  id: number; code: string; name: string; name_en?: string;
  parent_id?: number; account_type: string; account_nature: string;
  balance: number; is_active: number; level: number;
  children?: Account[];
}

type AccType = 'assets' | 'liabilities' | 'equity' | 'revenue' | 'expenses';

const TYPE_META: Record<AccType, { label: string; variant: 'primary' | 'danger' | 'success' | 'info' | 'orange'; color: string }> = {
  assets: { label: 'أصول', variant: 'primary', color: 'text-blue-600' },
  liabilities: { label: 'خصوم', variant: 'danger', color: 'text-rose-600' },
  equity: { label: 'حقوق ملكية', variant: 'success', color: 'text-emerald-600' },
  revenue: { label: 'إيرادات', variant: 'info', color: 'text-sky-600' },
  expenses: { label: 'مصروفات', variant: 'orange', color: 'text-orange-600' },
};

const fmt = (n: number) => n.toLocaleString('ar-EG', { minimumFractionDigits: 2 });

function buildTree(flat: Account[]): Account[] {
  const map = new Map<number, Account>();
  const roots: Account[] = [];
  flat.forEach(a => map.set(a.id, { ...a, children: [] }));
  flat.forEach(a => {
    const node = map.get(a.id)!;
    if (a.parent_id && map.has(a.parent_id)) map.get(a.parent_id)!.children!.push(node);
    else roots.push(node);
  });
  return roots;
}

function flatten(accs: Account[]): Account[] {
  return accs.flatMap(a => [a, ...flatten(a.children || [])]);
}

const emptyForm = () => ({
  code: '', name: '', name_en: '', parent_id: '', account_type: '', account_nature: '', balance: '0', is_active: true,
});

export default function AccountsPage() {
  const { success, error: toastError } = useToast();
  const [tree, setTree] = useState<Account[]>([]);
  const [allFlat, setAllFlat] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Account | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm());

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch('/api/accounts');
      const d = await r.json();
      const flat: Account[] = Array.isArray(d) ? d : (d.data || []);
      setTree(buildTree(flat));
      setAllFlat(flat);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const toggle = (id: number) => setExpanded(prev => {
    const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n;
  });

  function openAdd() { setEditing(null); setForm(emptyForm()); setShowModal(true); }
  function openEdit(a: Account) {
    setEditing(a);
    setForm({
      code: a.code, name: a.name, name_en: a.name_en || '',
      parent_id: a.parent_id?.toString() || '', account_type: a.account_type,
      account_nature: a.account_nature, balance: a.balance.toString(), is_active: a.is_active === 1
    });
    setShowModal(true);
  }

  async function handleDelete(id: number) {
    if (!confirm('هل تريد حذف هذا الحساب؟')) return;
    const r = await fetch(`/api/accounts/${id}`, { method: 'DELETE' });
    if (r.ok) { load(); success('تم الحذف', 'تم حذف الحساب'); }
    else toastError('خطأ', 'حدث خطأ في الحذف');
  }

  async function handleSave() {
    if (!form.name) { toastError('خطأ', 'اسم الحساب مطلوب'); return; }
    setSaving(true);
    try {
      const url = editing ? `/api/accounts/${editing.id}` : '/api/accounts';
      const r = await fetch(url, {
        method: editing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, parent_id: form.parent_id && form.parent_id !== 'none' ? parseInt(form.parent_id) : null, balance: parseFloat(form.balance) || 0 }),
      });
      if (r.ok) { setShowModal(false); load(); success(editing ? 'تم التحديث' : 'تم الإضافة', 'تمت العملية بنجاح'); }
      else toastError('خطأ', 'حدث خطأ في الحفظ');
    } finally { setSaving(false); }
  }

  // Stats
  const typeStats = Object.keys(TYPE_META).map(t => ({
    type: t as AccType,
    count: allFlat.filter(a => a.account_type === t).length,
    total: allFlat.filter(a => a.account_type === t).reduce((s, a) => s + a.balance, 0),
  }));

  // Filter
  const filtered = (search || typeFilter)
    ? allFlat.filter(a =>
      (!search || a.name.toLowerCase().includes(search.toLowerCase()) || a.code.includes(search)) &&
      (!typeFilter || a.account_type === typeFilter)
    )
    : null;

  // Render tree row
  const renderRow = (acc: Account, level = 0): React.ReactNode => {
    const hasChildren = (acc.children?.length || 0) > 0;
    const isOpen = expanded.has(acc.id);
    const meta = TYPE_META[acc.account_type as AccType];
    return (
      <div key={acc.id}>
        <div className={cn(
          'flex items-center gap-2 px-4 py-2.5 border-b border-slate-50 hover:bg-slate-50/60 transition-colors group',
        )} style={{ paddingRight: `${16 + level * 20}px` }}>
          {/* Expand toggle */}
          <button onClick={() => hasChildren && toggle(acc.id)} className={cn('w-5 h-5 flex items-center justify-center rounded text-slate-400 hover:text-slate-600 transition-colors', !hasChildren && 'pointer-events-none')}>
            {hasChildren ? (isOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />) : <span className="w-3.5 h-3.5 border-r-2 border-b-2 border-slate-200 inline-block" />}
          </button>
          {hasChildren
            ? (isOpen ? <FolderOpen className="w-4 h-4 text-amber-500 shrink-0" /> : <Folder className="w-4 h-4 text-amber-400 shrink-0" />)
            : <FileText className="w-4 h-4 text-slate-300 shrink-0" />}

          {/* Code */}
          <span className="font-mono text-xs text-slate-500 w-16 shrink-0">{acc.code}</span>

          {/* Name */}
          <span className={cn('flex-1 text-sm font-medium text-slate-800 truncate', level === 0 && 'font-bold')}>{acc.name}</span>

          {/* Type badge */}
          {meta && <Badge variant={meta.variant as any} className="hidden sm:inline-flex shrink-0">{meta.label}</Badge>}

          {/* Nature */}
          <span className="hidden md:inline text-xs text-slate-400 w-12 shrink-0">{acc.account_nature === 'debit' ? 'مدين' : 'دائن'}</span>

          {/* Balance */}
          <span className={cn('text-sm font-bold numeric w-28 text-left shrink-0', acc.balance > 0 ? 'text-emerald-600' : acc.balance < 0 ? 'text-rose-600' : 'text-slate-400')}>
            {fmt(acc.balance)}
          </span>

          {/* Status */}
          <span className={cn('w-2 h-2 rounded-full shrink-0', acc.is_active ? 'bg-emerald-400' : 'bg-slate-200')} title={acc.is_active ? 'نشط' : 'غير نشط'} />

          {/* Actions */}
          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
            <Button variant="ghost" size="icon-sm" onClick={() => openEdit(acc)}><Edit className="w-3.5 h-3.5 text-amber-500" /></Button>
            <Button variant="ghost-destructive" size="icon-sm" onClick={() => handleDelete(acc.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
          </div>
        </div>
        {hasChildren && isOpen && acc.children!.map(child => renderRow(child, level + 1))}
      </div>
    );
  };

  const displayAccounts = filtered || tree;

  return (
    <Layout>
      <div className="space-y-5 animate-fade-up">
        <PageHeader
          title="دليل الحسابات"
          description="شجرة الحسابات المحاسبية وأرصدتها"
          icon={<BookOpen className="w-5 h-5 text-amber-600" />}
          iconBg="bg-amber-100"
          actions={
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setExpanded(new Set(allFlat.map(a => a.id)))}>توسيع الكل</Button>
              <Button variant="outline" size="sm" onClick={() => setExpanded(new Set())}>طي الكل</Button>
              <Button onClick={openAdd}><Plus className="w-4 h-4" /> حساب جديد</Button>
            </div>
          }
        />

        {/* Type stats */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {typeStats.map(s => {
            const meta = TYPE_META[s.type];
            return (
              <button key={s.type}
                onClick={() => setTypeFilter(typeFilter === s.type ? '' : s.type)}
                className={cn('rounded-2xl p-3 border text-center transition-all hover:shadow-sm',
                  typeFilter === s.type ? 'border-blue-300 bg-blue-50 shadow-sm' : 'border-slate-100 bg-white'
                )}>
                <p className={cn('text-lg font-bold', meta.color)}>{s.count}</p>
                <p className="text-xs text-slate-500 mt-0.5 font-medium">{meta.label}</p>
              </button>
            );
          })}
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-50">
            <div className="relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              <input placeholder="بحث بالاسم أو الكود..."
                value={search} onChange={e => { setSearch(e.target.value); if (e.target.value) setExpanded(new Set(allFlat.map(a => a.id))); }}
                className="h-9 pr-9 pl-4 w-64 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/15 focus:bg-white transition-all"
              />
            </div>
            <div className="flex items-center gap-2">
              {typeFilter && <Button size="sm" variant="outline" onClick={() => setTypeFilter('')}><X className="w-3 h-3" /> مسح الفلتر</Button>}
              <span className="text-xs text-slate-400">{allFlat.length} حساب</span>
            </div>
          </div>

          {/* Table header */}
          <div className="flex items-center gap-2 px-4 py-2 bg-slate-50 border-b border-slate-100 text-xs font-semibold text-slate-500 uppercase tracking-wide">
            <div className="w-5" />
            <div className="w-4" />
            <div className="w-16">الكود</div>
            <div className="flex-1">اسم الحساب</div>
            <div className="hidden sm:block w-20">النوع</div>
            <div className="hidden md:block w-12">الطبيعة</div>
            <div className="w-28 text-left">الرصيد</div>
            <div className="w-2" />
            <div className="w-16" />
          </div>

          {loading ? (
            <div className="p-6 space-y-3 animate-pulse">
              {[1, 2, 3, 4, 5].map(i => <div key={i} className="h-10 skeleton rounded-xl" />)}
            </div>
          ) : displayAccounts.length === 0 ? (
            <div className="empty-state py-16">
              <div className="empty-state-icon"><BookOpen className="w-6 h-6" /></div>
              <p className="text-sm font-semibold text-slate-600">لا توجد حسابات</p>
            </div>
          ) : filtered ? (
            /* Flat list when searching */
            filtered.map(a => {
              const meta = TYPE_META[a.account_type as AccType];
              return (
                <div key={a.id} className="flex items-center gap-2 px-4 py-2.5 border-b border-slate-50 hover:bg-slate-50/60 transition-colors group">
                  <div className="w-5" /><FileText className="w-4 h-4 text-slate-300 shrink-0" />
                  <span className="font-mono text-xs text-slate-500 w-16 shrink-0">{a.code}</span>
                  <span className="flex-1 text-sm font-medium text-slate-800 truncate">{a.name}</span>
                  {meta && <Badge variant={meta.variant as any} className="hidden sm:inline-flex shrink-0">{meta.label}</Badge>}
                  <span className="hidden md:inline text-xs text-slate-400 w-12 shrink-0">{a.account_nature === 'debit' ? 'مدين' : 'دائن'}</span>
                  <span className={cn('text-sm font-bold numeric w-28 text-left shrink-0', a.balance > 0 ? 'text-emerald-600' : a.balance < 0 ? 'text-rose-600' : 'text-slate-400')}>{fmt(a.balance)}</span>
                  <span className={cn('w-2 h-2 rounded-full shrink-0', a.is_active ? 'bg-emerald-400' : 'bg-slate-200')} />
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                    <Button variant="ghost" size="icon-sm" onClick={() => openEdit(a)}><Edit className="w-3.5 h-3.5 text-amber-500" /></Button>
                    <Button variant="ghost-destructive" size="icon-sm" onClick={() => handleDelete(a.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                  </div>
                </div>
              );
            })
          ) : (
            tree.map(a => renderRow(a))
          )}
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal-panel max-w-xl">
            <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-l from-amber-600 to-amber-500 text-white">
              <h2 className="font-bold text-lg flex items-center gap-2"><BookOpen className="w-5 h-5" />{editing ? 'تعديل الحساب' : 'إضافة حساب جديد'}</h2>
              <button onClick={() => setShowModal(false)} className="text-white/70 hover:text-white hover:bg-white/10 rounded-lg p-1.5 transition-colors"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6 bg-slate-50 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">كود الحساب</label><Input value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} className="bg-white" dir="ltr" /></div>
                <div className="space-y-1.5"><label className="text-xs font-semibold text-slate-600">الرصيد الافتتاحي</label><Input type="number" value={form.balance} onChange={e => setForm({ ...form, balance: e.target.value })} className="bg-white" /></div>
                <div className="space-y-1.5 col-span-2"><label className="text-xs font-semibold text-slate-600">اسم الحساب (عربي) *</label><Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="bg-white" /></div>
                <div className="space-y-1.5 col-span-2"><label className="text-xs font-semibold text-slate-600">الاسم الإنجليزي (اختياري)</label><Input value={form.name_en} onChange={e => setForm({ ...form, name_en: e.target.value })} className="bg-white" dir="ltr" /></div>
                <div className="space-y-1.5 col-span-2">
                  <label className="text-xs font-semibold text-slate-600">الحساب الرئيسي</label>
                  <Select value={form.parent_id} onValueChange={v => setForm({ ...form, parent_id: v })}>
                    <SelectTrigger className="bg-white h-9 rounded-xl border-slate-200 text-sm"><SelectValue placeholder="بدون حساب رئيسي" /></SelectTrigger>
                    <SelectContent className="max-h-60">
                      <SelectItem value="none">بدون حساب رئيسي</SelectItem>
                      {allFlat.map(a => <SelectItem key={a.id} value={a.id.toString()}>{a.code} — {a.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-600">نوع الحساب</label>
                  <Select value={form.account_type} onValueChange={v => setForm({ ...form, account_type: v })}>
                    <SelectTrigger className="bg-white h-9 rounded-xl border-slate-200 text-sm"><SelectValue placeholder="اختر النوع" /></SelectTrigger>
                    <SelectContent>
                      {Object.entries(TYPE_META).map(([k, m]) => <SelectItem key={k} value={k}>{m.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-600">طبيعة الحساب</label>
                  <Select value={form.account_nature} onValueChange={v => setForm({ ...form, account_nature: v })}>
                    <SelectTrigger className="bg-white h-9 rounded-xl border-slate-200 text-sm"><SelectValue placeholder="اختر الطبيعة" /></SelectTrigger>
                    <SelectContent><SelectItem value="debit">مدين</SelectItem><SelectItem value="credit">دائن</SelectItem></SelectContent>
                  </Select>
                </div>
                <div className="flex items-center gap-2 bg-white p-3 rounded-xl border border-slate-200 col-span-2">
                  <input type="checkbox" id="acc-active" checked={form.is_active as boolean} onChange={e => setForm({ ...form, is_active: e.target.checked })} className="w-4 h-4 text-amber-600 rounded" />
                  <label htmlFor="acc-active" className="text-sm font-semibold text-slate-700 cursor-pointer">حساب نشط (يمكن استخدامه في القيود)</label>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-slate-100 bg-white">
              <Button variant="outline" onClick={() => setShowModal(false)}>إلغاء</Button>
              <Button variant="warning" onClick={handleSave} loading={saving}>{editing ? 'تحديث' : 'إضافة'}</Button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
