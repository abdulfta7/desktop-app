'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Layout } from '@/components/layout/layout';
import { Building2, Save, X } from 'lucide-react';

interface CompanyData {
  id?: number;
  name: string;
  name_en?: string;
  logo_url?: string;
  address?: string;
  phone?: string;
  fax?: string;
  email?: string;
  website?: string;
  tax_number?: string;
  commercial_register?: string;
  currency: string;
}

export default function CompanyPage() {
  const [companyData, setCompanyData] = useState<CompanyData>({
    name: '',
    currency: 'ج.م'
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  useEffect(() => {
    loadCompanyData();
  }, []);

  const loadCompanyData = async () => {
    try {
      const response = await fetch('/api/company');
      const result = await response.json();
      
      if (result.success && result.data) {
        setCompanyData(result.data);
      }
    } catch (error) {
      console.error('خطأ في جلب بيانات الشركة:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage(null);

    try {
      const response = await fetch('/api/company', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(companyData),
      });

      const result = await response.json();

      if (result.success) {
        setMessage({ type: 'success', text: 'تم تحديث بيانات الشركة بنجاح' });
      } else {
        setMessage({ type: 'error', text: result.error || 'حدث خطأ في التحديث' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'حدث خطأ في الاتصال' });
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (field: keyof CompanyData, value: string) => {
    setCompanyData(prev => ({ ...prev, [field]: value }));
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="text-gray-500">جاري التحميل...</div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">بيانات الشركة</h1>
            <p className="text-gray-500">إدارة المعلومات الأساسية للشركة</p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5" />
              معلومات الشركة
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-medium">اسم الشركة (عربي) *</label>
                <Input
                  value={companyData.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                  placeholder="أدخل اسم الشركة بالعربية"
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">اسم الشركة (إنجليزي)</label>
                <Input
                  value={companyData.name_en || ''}
                  onChange={(e) => handleChange('name_en', e.target.value)}
                  placeholder="أدخل اسم الشركة بالإنجليزية"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">العنوان</label>
                <Input
                  value={companyData.address || ''}
                  onChange={(e) => handleChange('address', e.target.value)}
                  placeholder="أدخل عنوان الشركة"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">رقم الهاتف</label>
                <Input
                  value={companyData.phone || ''}
                  onChange={(e) => handleChange('phone', e.target.value)}
                  placeholder="أدخل رقم الهاتف"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">الفاكس</label>
                <Input
                  value={companyData.fax || ''}
                  onChange={(e) => handleChange('fax', e.target.value)}
                  placeholder="أدخل رقم الفاكس"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">البريد الإلكتروني</label>
                <Input
                  type="email"
                  value={companyData.email || ''}
                  onChange={(e) => handleChange('email', e.target.value)}
                  placeholder="أدخل البريد الإلكتروني"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">الموقع الإلكتروني</label>
                <Input
                  value={companyData.website || ''}
                  onChange={(e) => handleChange('website', e.target.value)}
                  placeholder="أدخل الموقع الإلكتروني"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">الرقم الضريبي</label>
                <Input
                  value={companyData.tax_number || ''}
                  onChange={(e) => handleChange('tax_number', e.target.value)}
                  placeholder="أدخل الرقم الضريبي"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">السجل التجاري</label>
                <Input
                  value={companyData.commercial_register || ''}
                  onChange={(e) => handleChange('commercial_register', e.target.value)}
                  placeholder="أدخل رقم السجل التجاري"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">العملة</label>
                <Input
                  value={companyData.currency}
                  onChange={(e) => handleChange('currency', e.target.value)}
                  placeholder="أدخل العملة الافتراضية"
                />
              </div>
            </div>

            {message && (
              <div className={`mt-4 p-3 rounded-md ${
                message.type === 'success' ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'
              }`}>
                <div className="flex items-center gap-2">
                  {message.type === 'success' ? (
                    <span className="text-lg">✓</span>
                  ) : (
                    <X className="h-4 w-4" />
                  )}
                  <span>{message.text}</span>
                </div>
              </div>
            )}

            <div className="mt-6 flex gap-3">
              <Button onClick={handleSave} disabled={saving} className="min-w-[120px]">
                {saving ? (
                  <span>جاري الحفظ...</span>
                ) : (
                  <>
                    <Save className="h-4 w-4 ml-2" />
                    حفظ
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}