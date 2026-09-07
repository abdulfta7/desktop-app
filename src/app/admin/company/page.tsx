'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/ui/page-header';
import { Layout } from '@/components/layout/layout';
import { useToast } from '@/components/ui/toast';
import { Building2, Save, Globe, Phone, Mail, FileText, Hash } from 'lucide-react';

interface CompanyData {
  id?: number; name: string; name_en?: string; logo_url?: string;
  address?: string; phone?: string; fax?: string; email?: string;
  website?: string; tax_number?: string; commercial_register?: string; currency: string;
}

export default function CompanyPage() {
  const { success, error: toastError } = useToast();
  const [data, setData] = useState<CompanyData>({ name: '', currency: 'ج.م' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch('/api/company').then(r => r.json()).then(d => {
      if (d.success && d.data) setData(d.data);
    }).finally(() => setLoading(false));
  }, []);

  async function handleSave() {
    setSaving(true);
    try {
      const r = await fetch('/api/company', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      const d = await r.json();
      if (d.success) success('تم الحفظ', 'تم تحديث بيانات الشركة بنجاح');
      else toastError('خطأ', d.error || 'حدث خطأ في الحفظ');
    } finally { setSaving(false); }
  }

  const f = (k: keyof CompanyData, v: string) => setData(prev => ({ ...prev, [k]: v }));

  if (loading) return (
    <Layout>
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    </Layout>
  );

  const Field = ({ label, field, type = 'text', placeholder = '', dir = 'rtl', icon: Icon }: any) => (
    <div className="space-y-1.5">
      <label className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
        {Icon && <Icon className="w-3.5 h-3.5 text-slate-400" />}{label}
      </label>
      <Input type={type} value={(data[field as keyof CompanyData] as string) || ''} onChange={e => f(field, e.target.value)} placeholder={placeholder} dir={dir} className="bg-white" />
    </div>
  );

  return (
    <Layout>
      <div className="space-y-5 animate-fade-up">
        <PageHeader
          title="بيانات الشركة"
          description="المعلومات الأساسية التي تظهر في الفواتير والتقارير"
          icon={<Building2 className="w-5 h-5 text-blue-600" />}
          iconBg="bg-blue-100"
          actions={<Button onClick={handleSave} loading={saving}><Save className="w-4 h-4" /> حفظ التغييرات</Button>}
        />

        <div className="grid gap-5 lg:grid-cols-2">
          {/* Basic info */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
            <h2 className="font-bold text-slate-700 flex items-center gap-2 text-sm"><Building2 className="w-4 h-4 text-blue-500" />المعلومات الأساسية</h2>
            <Field label="اسم الشركة (عربي) *" field="name" placeholder="الاسم بالعربية" />
            <Field label="اسم الشركة (إنجليزي)" field="name_en" placeholder="Company name in English" dir="ltr" />
            <Field label="العنوان" field="address" placeholder="العنوان الكامل" icon={Globe} />
            <Field label="العملة الافتراضية" field="currency" placeholder="ج.م" />
          </div>

          {/* Contact */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
            <h2 className="font-bold text-slate-700 flex items-center gap-2 text-sm"><Phone className="w-4 h-4 text-blue-500" />معلومات التواصل</h2>
            <Field label="رقم الهاتف" field="phone" placeholder="01xxxxxxxxx" dir="ltr" icon={Phone} />
            <Field label="الفاكس" field="fax" placeholder="رقم الفاكس" dir="ltr" />
            <Field label="البريد الإلكتروني" field="email" type="email" placeholder="info@company.com" dir="ltr" icon={Mail} />
            <Field label="الموقع الإلكتروني" field="website" placeholder="www.company.com" dir="ltr" icon={Globe} />
          </div>

          {/* Legal */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4 lg:col-span-2">
            <h2 className="font-bold text-slate-700 flex items-center gap-2 text-sm"><FileText className="w-4 h-4 text-blue-500" />البيانات القانونية</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="الرقم الضريبي" field="tax_number" placeholder="الرقم الضريبي" icon={Hash} />
              <Field label="السجل التجاري" field="commercial_register" placeholder="رقم السجل التجاري" />
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
