'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Layout } from '@/components/layout/layout';
import { Users, Plus, Edit, Trash, Search, Phone, Mail, MapPin } from 'lucide-react';

interface Customer {
  id: number;
  code: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  tax_number: string;
  credit_limit: number;
  current_balance: number;
  status: string;
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    phone: '',
    email: '',
    address: '',
    tax_number: '',
    credit_limit: '0',
    current_balance: '0',
    status: 'active'
  });

  useEffect(() => {
    loadCustomers();
  }, []);

  const loadCustomers = async () => {
    try {
      const response = await fetch('/api/customers');
      const result = await response.json();
      
      if (result.success) {
        setCustomers(result.data);
      }
    } catch (error) {
      console.error('خطأ في جلب العملاء:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredCustomers = customers.filter(customer =>
    customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    customer.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
    customer.phone?.includes(searchTerm) ||
    customer.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleDelete = async (customerId: number) => {
    if (!confirm('هل أنت متأكد من حذف هذا العميل؟')) return;

    try {
      const response = await fetch(`/api/customers/${customerId}`, {
        method: 'DELETE',
      });

      const result = await response.json();

      if (result.success) {
        loadCustomers();
      } else {
        alert(result.error || 'حدث خطأ في الحذف');
      }
    } catch (error) {
      alert('حدث خطأ في الاتصال');
    }
  };

  const handleEdit = (customer: Customer) => {
    setSelectedCustomer(customer);
    setFormData({
      code: customer.code || '',
      name: customer.name || '',
      phone: customer.phone || '',
      email: customer.email || '',
      address: customer.address || '',
      tax_number: customer.tax_number || '',
      credit_limit: customer.credit_limit?.toString() || '0',
      current_balance: customer.current_balance?.toString() || '0',
      status: customer.status || 'active'
    });
    setShowAddModal(true);
  };

  const handleOpenAddModal = () => {
    setSelectedCustomer(null);
    setFormData({
      code: '',
      name: '',
      phone: '',
      email: '',
      address: '',
      tax_number: '',
      credit_limit: '0',
      current_balance: '0',
      status: 'active'
    });
    setShowAddModal(true);
  };

  const handleSubmit = async () => {
    try {
      const url = selectedCustomer 
        ? `/api/customers/${selectedCustomer.id}`
        : '/api/customers';
      
      const method = selectedCustomer ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          credit_limit: parseFloat(formData.credit_limit) || 0,
          current_balance: parseFloat(formData.current_balance) || 0
        })
      });

      if (response.ok) {
        setShowAddModal(false);
        loadCustomers();
      } else {
        const err = await response.json();
        alert(err.error || 'حدث خطأ في الحفظ');
      }
    } catch (error) {
      alert('حدث خطأ في الاتصال');
    }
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
      <div className="space-y-6 animate-fade-in p-2">
        <div className="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3 text-gray-800">
              <div className="bg-sky-100 p-2 rounded-xl">
                <Users className="w-8 h-8 text-sky-600" />
              </div>
              <span className="text-gradient">إدارة العملاء</span>
            </h1>
            <p className="text-gray-500 mt-1 mr-14">إدارة بيانات العملاء وأرصدتهم</p>
          </div>
          <Button onClick={handleOpenAddModal} className="flex items-center gap-2 bg-gradient-to-r from-sky-500 to-sky-600 hover:from-sky-600 hover:to-sky-700 shadow-md hover:shadow-lg transition-all rounded-xl px-6 py-5 h-auto text-base">
            <Plus className="w-5 h-5 ml-1" />
            إضافة عميل
          </Button>
        </div>

        <Card className="card-premium overflow-hidden border-0">
          <CardHeader className="bg-gray-50/50 border-b border-gray-100 py-4">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              <CardTitle className="text-lg font-semibold text-gray-700 flex items-center gap-2">
                <Users className="h-5 w-5 text-gray-400" />
                قائمة العملاء
              </CardTitle>
              <div className="relative w-full md:w-auto">
                <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <Input
                  placeholder="ابحث بالاسم، الكود، الهاتف..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pr-10 w-full md:w-80 h-11 bg-white border-gray-200 rounded-xl shadow-sm focus:ring-sky-500 focus:border-sky-500 transition-all"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-right">
                <thead className="bg-gray-50/80 text-gray-600 font-medium">
                  <tr>
                    <th className="px-6 py-4 rounded-tr-lg">الكود</th>
                    <th className="px-6 py-4">اسم العميل</th>
                    <th className="px-6 py-4">معلومات الاتصال</th>
                    <th className="px-6 py-4">الرصيد الحالي</th>
                    <th className="px-6 py-4">الحالة</th>
                    <th className="px-6 py-4 rounded-tl-lg text-left">الإجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {filteredCustomers.map((customer) => (
                    <tr key={customer.id} className="hover:bg-sky-50/30 transition-colors group">
                      <td className="px-6 py-4 font-semibold text-gray-700">{customer.code}</td>
                      <td className="px-6 py-4">
                        <div className="font-bold text-gray-800">{customer.name}</div>
                        {customer.address && (
                          <div className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {customer.address}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="space-y-1">
                          {customer.phone && (
                            <div className="flex items-center gap-1 text-sm text-gray-600 bg-gray-50 px-2 py-1 rounded-md w-fit">
                              <Phone className="h-3 w-3 text-sky-500" />
                              <span dir="ltr">{customer.phone}</span>
                            </div>
                          )}
                          {customer.email && (
                            <div className="flex items-center gap-1 text-xs text-gray-500">
                              <Mail className="h-3 w-3" />
                              {customer.email}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`font-bold text-base ${customer.current_balance > 0 ? 'text-emerald-600' : customer.current_balance < 0 ? 'text-rose-600' : 'text-gray-500'}`}>
                          {customer.current_balance.toLocaleString()} ج.م
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
                          customer.status === 'active' 
                            ? 'bg-emerald-50 text-emerald-600 border-emerald-200' 
                            : 'bg-rose-50 text-rose-600 border-rose-200'
                        }`}>
                          {customer.status === 'active' ? 'نشط' : 'غير نشط'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex gap-2 justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-blue-500 hover:bg-blue-50 hover:text-blue-700 h-8 w-8 p-0 rounded-lg shadow-sm border border-transparent hover:border-blue-200"
                            onClick={() => handleEdit(customer)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-rose-500 hover:bg-rose-50 hover:text-rose-700 h-8 w-8 p-0 rounded-lg shadow-sm border border-transparent hover:border-rose-200"
                            onClick={() => handleDelete(customer.id)}
                          >
                            <Trash className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* نافذة الإضافة/التعديل */}
        {showAddModal && (
          <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in p-4">
            <Card className="w-full max-w-2xl shadow-2xl border-0 overflow-hidden rounded-2xl animate-slide-in">
              <CardHeader className="bg-gradient-to-r from-sky-500 to-sky-600 text-white p-6">
                <CardTitle className="text-xl flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  {selectedCustomer ? 'تعديل بيانات العميل' : 'إضافة عميل جديد'}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6 bg-gray-50 max-h-[75vh] overflow-y-auto custom-scrollbar">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700">كود العميل</label>
                    <Input
                      value={formData.code}
                      onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                      placeholder="كود مميز للعميل"
                      className="bg-white rounded-xl h-11 border-gray-200"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700">اسم العميل</label>
                    <Input
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="اسم العميل الكامل"
                      className="bg-white rounded-xl h-11 border-gray-200"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700">رقم الهاتف</label>
                    <Input
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="رقم الهاتف"
                      className="bg-white rounded-xl h-11 border-gray-200 ltr"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700">البريد الإلكتروني</label>
                    <Input
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="example@domain.com"
                      className="bg-white rounded-xl h-11 border-gray-200 ltr"
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-sm font-semibold text-gray-700">العنوان</label>
                    <Input
                      value={formData.address}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      placeholder="العنوان بالكامل"
                      className="bg-white rounded-xl h-11 border-gray-200"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700">الرقم الضريبي</label>
                    <Input
                      value={formData.tax_number}
                      onChange={(e) => setFormData({ ...formData, tax_number: e.target.value })}
                      placeholder="الرقم الضريبي"
                      className="bg-white rounded-xl h-11 border-gray-200"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700">الحد الائتماني</label>
                    <Input
                      type="number"
                      value={formData.credit_limit}
                      onChange={(e) => setFormData({ ...formData, credit_limit: e.target.value })}
                      placeholder="0.00"
                      className="bg-white rounded-xl h-11 border-gray-200"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700">الرصيد الافتتاحي</label>
                    <Input
                      type="number"
                      value={formData.current_balance}
                      onChange={(e) => setFormData({ ...formData, current_balance: e.target.value })}
                      placeholder="0.00"
                      className="bg-white rounded-xl h-11 border-gray-200"
                      disabled={!!selectedCustomer} // الرصيد الافتتاحي يحدد عند الإنشاء فقط
                    />
                  </div>
                  <div className="flex items-center gap-3 bg-white p-4 rounded-xl border border-gray-200 mt-2">
                    <input
                      type="checkbox"
                      id="isActiveCustomer"
                      checked={formData.status === 'active'}
                      onChange={(e) => setFormData({ ...formData, status: e.target.checked ? 'active' : 'inactive' })}
                      className="w-5 h-5 text-sky-600 rounded focus:ring-sky-500 border-gray-300"
                    />
                    <label htmlFor="isActiveCustomer" className="text-sm font-bold text-gray-700 cursor-pointer">
                      عميل نشط
                    </label>
                  </div>
                </div>
                <div className="flex gap-3 justify-end mt-8 pt-6 border-t border-gray-200">
                  <Button variant="outline" onClick={() => setShowAddModal(false)} className="rounded-xl px-6 h-11 font-medium text-gray-600 bg-white">
                    إلغاء
                  </Button>
                  <Button onClick={handleSubmit} className="rounded-xl px-8 h-11 font-medium bg-sky-600 hover:bg-sky-700 text-white shadow-md shadow-sky-200">
                    {selectedCustomer ? 'تحديث العميل' : 'إضافة العميل'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </Layout>
  );
}