'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Layout } from '@/components/layout/layout';

export default function DesignSystemPage() {
  return (
    <Layout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-heading mb-2">نظام التصميم</h1>
          <p className="text-gray-600">دليل كامل للهوية البصرية لنظام الإدارة والمحاسبة</p>
        </div>

        {/* نظام الألوان */}
        <section>
          <h2 className="text-2xl font-bold text-heading mb-6 flex items-center gap-2">
            <span className="w-2 h-8 bg-primary-600 rounded"></span>
            نظام الألوان
          </h2>

          {/* الألوان الأساسية */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>الألوان الأساسية (Brand Colors)</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-5 gap-4">
                {[
                  { name: 'primary-50', value: '#EFF6FF', usage: 'خلفيات فاتحة' },
                  { name: 'primary-100', value: '#DBEAFE', usage: 'خلفيات ثانوية' },
                  { name: 'primary-500', value: '#3B82F6', usage: 'أيقونات/حالات' },
                  { name: 'primary-600', value: '#2563EB', usage: 'الأزرار/الروابط' },
                  { name: 'primary-700', value: '#1D4ED8', usage: 'حالات hover' },
                ].map((color) => (
                  <div key={color.name} className="space-y-2">
                    <div 
                      className="h-20 rounded-lg shadow-sm"
                      style={{ backgroundColor: color.value }}
                    ></div>
                    <div>
                      <p className="font-semibold text-sm">{color.name}</p>
                      <p className="text-xs text-gray-500">{color.value}</p>
                      <p className="text-xs text-gray-400">{color.usage}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* الألوان المحايدة */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>الألوان المحايدة (Neutral Colors)</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-5 gap-4">
                {[
                  { name: 'neutral-50', value: '#F9FAFB', usage: 'خلفية رئيسية' },
                  { name: 'neutral-100', value: '#F3F4F6', usage: 'خلفيات فرعية' },
                  { name: 'neutral-200', value: '#E5E7EB', usage: 'الحدود' },
                  { name: 'neutral-500', value: '#6B7280', usage: 'نصوص ثانوية' },
                  { name: 'neutral-800', value: '#1F2937', usage: 'نصوص رئيسية' },
                ].map((color) => (
                  <div key={color.name} className="space-y-2">
                    <div 
                      className="h-20 rounded-lg shadow-sm"
                      style={{ backgroundColor: color.value }}
                    ></div>
                    <div>
                      <p className="font-semibold text-sm">{color.name}</p>
                      <p className="text-xs text-gray-500">{color.value}</p>
                      <p className="text-xs text-gray-400">{color.usage}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* الألوان الدلالية */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>الألوان الدلالية (Semantic Colors)</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {/* نجاح */}
                <div>
                  <h3 className="font-semibold mb-3">نجاح/أرباح/مدفوع (Success)</h3>
                  <div className="grid grid-cols-5 gap-4">
                    {[
                      { name: 'success-50', value: '#ECFDF5', usage: 'خلفية فاتحة' },
                      { name: 'success-100', value: '#D1FAE5', usage: 'شارات' },
                      { name: 'success-500', value: '#10B981', usage: 'أيقونات' },
                      { name: 'success-600', value: '#059669', usage: 'نصوص' },
                      { name: 'success-700', value: '#047857', usage: 'hover' },
                    ].map((color) => (
                      <div key={color.name} className="space-y-2">
                        <div 
                          className="h-20 rounded-lg shadow-sm"
                          style={{ backgroundColor: color.value }}
                        ></div>
                        <div>
                          <p className="font-semibold text-sm">{color.name}</p>
                          <p className="text-xs text-gray-500">{color.value}</p>
                          <p className="text-xs text-gray-400">{color.usage}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* خطر */}
                <div>
                  <h3 className="font-semibold mb-3">خطر/خصوم/متأخر/مرتجع (Danger)</h3>
                  <div className="grid grid-cols-5 gap-4">
                    {[
                      { name: 'danger-50', value: '#FEF2F2', usage: 'خلفية فاتحة' },
                      { name: 'danger-100', value: '#FEE2E2', usage: 'شارات' },
                      { name: 'danger-500', value: '#EF4444', usage: 'أيقونات' },
                      { name: 'danger-600', value: '#DC2626', usage: 'نصوص' },
                      { name: 'danger-700', value: '#B91C1C', usage: 'hover' },
                    ].map((color) => (
                      <div key={color.name} className="space-y-2">
                        <div 
                          className="h-20 rounded-lg shadow-sm"
                          style={{ backgroundColor: color.value }}
                        ></div>
                        <div>
                          <p className="font-semibold text-sm">{color.name}</p>
                          <p className="text-xs text-gray-500">{color.value}</p>
                          <p className="text-xs text-gray-400">{color.usage}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* تنبيه */}
                <div>
                  <h3 className="font-semibold mb-3">تنبيه/معلق/مسودة (Warning)</h3>
                  <div className="grid grid-cols-5 gap-4">
                    {[
                      { name: 'warning-50', value: '#FFFBEB', usage: 'خلفية فاتحة' },
                      { name: 'warning-100', value: '#FEF3C7', usage: 'شارات' },
                      { name: 'warning-500', value: '#F59E0B', usage: 'أيقونات' },
                      { name: 'warning-600', value: '#D97706', usage: 'نصوص' },
                      { name: 'warning-700', value: '#B45309', usage: 'hover' },
                    ].map((color) => (
                      <div key={color.name} className="space-y-2">
                        <div 
                          className="h-20 rounded-lg shadow-sm"
                          style={{ backgroundColor: color.value }}
                        ></div>
                        <div>
                          <p className="font-semibold text-sm">{color.name}</p>
                          <p className="text-xs text-gray-500">{color.value}</p>
                          <p className="text-xs text-gray-400">{color.usage}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* معلومة */}
                <div>
                  <h3 className="font-semibold mb-3">معلومة/محايد ثانوي (Info)</h3>
                  <div className="grid grid-cols-5 gap-4">
                    {[
                      { name: 'info-50', value: '#F0F9FF', usage: 'خلفية فاتحة' },
                      { name: 'info-100', value: '#E0F2FE', usage: 'شارات' },
                      { name: 'info-500', value: '#0EA5E9', usage: 'أيقونات' },
                      { name: 'info-600', value: '#0284C7', usage: 'نصوص' },
                      { name: 'info-700', value: '#0369A1', usage: 'hover' },
                    ].map((color) => (
                      <div key={color.name} className="space-y-2">
                        <div 
                          className="h-20 rounded-lg shadow-sm"
                          style={{ backgroundColor: color.value }}
                        ></div>
                        <div>
                          <p className="font-semibold text-sm">{color.name}</p>
                          <p className="text-xs text-gray-500">{color.value}</p>
                          <p className="text-xs text-gray-400">{color.usage}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* الألوان المحاسبية */}
          <Card>
            <CardHeader>
              <CardTitle>الألوان المحاسبية الخاصة (Accounting Colors)</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div 
                    className="h-20 rounded-lg shadow-sm debit-bg"
                  ></div>
                  <div>
                    <p className="font-semibold text-sm debit">مدين (Debit)</p>
                    <p className="text-xs text-gray-500">#DC2626</p>
                    <p className="text-xs text-gray-400">يستخدم في القيود والأستاذ العام</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <div 
                    className="h-20 rounded-lg shadow-sm credit-bg"
                  ></div>
                  <div>
                    <p className="font-semibold text-sm credit">دائن (Credit)</p>
                    <p className="text-xs text-gray-500">#059669</p>
                    <p className="text-xs text-gray-400">يستخدم في القيود والأستاذ العام</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* نظام الخطوط */}
        <section>
          <h2 className="text-2xl font-bold text-heading mb-6 flex items-center gap-2">
            <span className="w-2 h-8 bg-primary-600 rounded"></span>
            نظام الخطوط
          </h2>

          <Card>
            <CardHeader>
              <CardTitle>الخطوط المستخدمة</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div>
                  <h3 className="font-semibold mb-3">خط العناوين: Tajawal</h3>
                  <div className="space-y-2">
                    <p className="text-3xl font-bold text-heading">عنوان رئيسي بوزن 700</p>
                    <p className="text-2xl font-semibold text-heading">عنوان فرعي بوزن 600</p>
                    <p className="text-xl font-medium text-heading">عنوان متوسط بوزن 500</p>
                  </div>
                </div>

                <div>
                  <h3 className="font-semibold mb-3">خط النصوص والجداول: Cairo</h3>
                  <div className="space-y-2">
                    <p className="text-base text-body">نص عادي بوزن 400 - يستخدم في النصوص الأساسية</p>
                    <p className="text-sm text-body">نص صغير بوزن 400 - يستخدم في الجداول والتفاصيل</p>
                    <p className="text-base font-semibold text-body">نص عريض بوزن 600 - يستخدم للتأكيد</p>
                  </div>
                </div>

                <div>
                  <h3 className="font-semibold mb-3">الأرقام: Cairo (Tabular)</h3>
                  <div className="space-y-2">
                    <p className="text-base text-tabular">123,456.78 ج.م</p>
                    <p className="text-sm text-tabular">12,345.67 ج.م</p>
                    <p className="text-lg text-tabular">1,234,567.89 ج.م</p>
                  </div>
                </div>

                <div>
                  <h3 className="font-semibold mb-3">سلّم الأحجام (Type Scale)</h3>
                  <div className="space-y-2">
                    <p className="text-xs text-body">نص صغير جداً (12px) - للنصوص الثانوية</p>
                    <p className="text-sm text-body">نص صغير (14px) - للجداول والتفاصيل</p>
                    <p className="text-base text-body">نص عادي (16px) - للنصوص الأساسية</p>
                    <p className="text-lg text-body">نص كبير (18px) - للعناوين الفرعية</p>
                    <p className="text-xl text-heading">نص كبير جداً (20px) - للعناوين</p>
                    <p className="text-2xl text-heading">نص ضخم (24px) - للعناوين الكبيرة</p>
                    <p className="text-3xl text-heading">نص ضخم جداً (30px) - للعناوين الرئيسية</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* لغة الأشكال */}
        <section>
          <h2 className="text-2xl font-bold text-heading mb-6 flex items-center gap-2">
            <span className="w-2 h-8 bg-primary-600 rounded"></span>
            لغة الأشكال
          </h2>

          <Card>
            <CardHeader>
              <CardTitle>نظام الحواف والحدود</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div>
                  <h3 className="font-semibold mb-3">نصف قطر الحواف (Border Radius)</h3>
                  <div className="flex gap-4">
                    <div className="text-center">
                      <div className="w-16 h-16 bg-primary-100 rounded-md mb-2"></div>
                      <p className="text-xs">صغير (6px)</p>
                    </div>
                    <div className="text-center">
                      <div className="w-16 h-16 bg-primary-100 rounded-lg mb-2"></div>
                      <p className="text-xs">متوسط (8px)</p>
                    </div>
                    <div className="text-center">
                      <div className="w-16 h-16 bg-primary-100 rounded-xl mb-2"></div>
                      <p className="text-xs">كبير (12px)</p>
                    </div>
                    <div className="text-center">
                      <div className="w-16 h-16 bg-primary-100 rounded-2xl mb-2"></div>
                      <p className="text-xs">كبير جداً (16px)</p>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="font-semibold mb-3">الأيقونات</h3>
                  <div className="flex gap-4 items-center">
                    <div className="text-center">
                      <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center mb-2">
                        <span className="text-primary-600 text-xs">SM</span>
                      </div>
                      <p className="text-xs">صغير (16px)</p>
                    </div>
                    <div className="text-center">
                      <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center mb-2">
                        <span className="text-primary-600 text-sm">MD</span>
                      </div>
                      <p className="text-xs">متوسط (20px)</p>
                    </div>
                    <div className="text-center">
                      <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center mb-2">
                        <span className="text-primary-600 text-base">LG</span>
                      </div>
                      <p className="text-xs">كبير (24px)</p>
                    </div>
                    <div className="text-center">
                      <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mb-2">
                        <span className="text-primary-600 text-lg">XL</span>
                      </div>
                      <p className="text-xs">كبير جداً (32px)</p>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="font-semibold mb-3">الظلال (Shadows)</h3>
                  <div className="flex gap-4">
                    <div className="text-center">
                      <div className="w-16 h-16 bg-white rounded-lg shadow-sm mb-2"></div>
                      <p className="text-xs">صغير</p>
                    </div>
                    <div className="text-center">
                      <div className="w-16 h-16 bg-white rounded-lg shadow-md mb-2"></div>
                      <p className="text-xs">متوسط</p>
                    </div>
                    <div className="text-center">
                      <div className="w-16 h-16 bg-white rounded-lg shadow-lg mb-2"></div>
                      <p className="text-xs">كبير</p>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* أمثلة المكونات */}
        <section>
          <h2 className="text-2xl font-bold text-heading mb-6 flex items-center gap-2">
            <span className="w-2 h-8 bg-primary-600 rounded"></span>
            أمثلة المكونات
          </h2>

          <div className="grid gap-6 md:grid-cols-2">
            {/* الأزرار */}
            <Card>
              <CardHeader>
                <CardTitle>الأزرار</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-semibold mb-2">أزرار أساسية</h3>
                    <div className="flex gap-2">
                      <button className="btn-primary">زر أساسي</button>
                      <button className="btn-primary" disabled>معطل</button>
                    </div>
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold mb-2">أزرار ثانوية</h3>
                    <div className="flex gap-2">
                      <button className="btn-secondary">ثانوي</button>
                      <button className="btn-secondary" disabled>معطل</button>
                    </div>
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold mb-2">أزرار نصية</h3>
                    <div className="flex gap-2">
                      <button className="btn-ghost">نصي</button>
                      <button className="btn-ghost" disabled>معطل</button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* شارات الحالة */}
            <Card>
              <CardHeader>
                <CardTitle>شارات الحالة</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  <span className="badge badge-success">مدفوع</span>
                  <span className="badge badge-danger">غير مدفوع</span>
                  <span className="badge badge-warning">معلق</span>
                  <span className="badge badge-info">قيد المعالجة</span>
                  <span className="badge badge-neutral">محايد</span>
                </div>
              </CardContent>
            </Card>

            {/* التنبيهات */}
            <Card>
              <CardHeader>
                <CardTitle>التنبيهات</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="alert alert-success">
                    <p className="font-semibold">نجاح</p>
                    <p className="text-sm">تمت العملية بنجاح</p>
                  </div>
                  <div className="alert alert-danger">
                    <p className="font-semibold">خطأ</p>
                    <p className="text-sm">حدث خطأ في العملية</p>
                  </div>
                  <div className="alert alert-warning">
                    <p className="font-semibold">تنبيه</p>
                    <p className="text-sm">يرجى التحقق من البيانات</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* الحقول */}
            <Card>
              <CardHeader>
                <CardTitle>حقول الإدخال</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold mb-2">حقل نصي</label>
                    <input type="text" placeholder="أدخل النص هنا" className="w-full" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold mb-2">قائمة منسدلة</label>
                    <select className="w-full">
                      <option>اختر من القائمة</option>
                      <option>خيار 1</option>
                      <option>خيار 2</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold mb-2">منطقة نص</label>
                    <textarea placeholder="أدخل النص الطويل هنا" className="w-full" rows="3"></textarea>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>
      </div>
    </Layout>
  );
}