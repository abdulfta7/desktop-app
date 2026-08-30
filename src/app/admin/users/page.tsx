'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Layout } from '@/components/layout/layout';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Users, Plus, Edit, Trash, Shield, Search } from 'lucide-react';

interface User {
  id: number;
  username: string;
  full_name: string;
  email: string;
  phone: string;
  role: string;
  is_active: boolean;
  created_at: string;
}

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    full_name: '',
    email: '',
    phone: '',
    role: 'user'
  });

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      const response = await fetch('/api/users');
      const result = await response.json();
      
      if (result.success) {
        setUsers(result.data);
      }
    } catch (error) {
      console.error('خطأ في جلب المستخدمين:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredUsers = users.filter(user =>
    user.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleDelete = async (userId: number) => {
    if (!confirm('هل أنت متأكد من حذف هذا المستخدم؟')) return;

    try {
      const response = await fetch(`/api/users/${userId}`, {
        method: 'DELETE',
      });

      const result = await response.json();

      if (result.success) {
        loadUsers();
      } else {
        alert(result.error || 'حدث خطأ في الحذف');
      }
    } catch (error) {
      alert('حدث خطأ في الاتصال');
    }
  };

  const handleEdit = (user: User) => {
    setSelectedUser(user);
    setFormData({
      username: user.username,
      password: '',
      full_name: user.full_name,
      email: user.email || '',
      phone: user.phone || '',
      role: user.role
    });
    setShowAddModal(true);
  };

  const handleOpenAddModal = () => {
    setSelectedUser(null);
    setFormData({
      username: '',
      password: '',
      full_name: '',
      email: '',
      phone: '',
      role: 'user'
    });
    setShowAddModal(true);
  };

  const handleSubmit = async () => {
    try {
      const url = selectedUser 
        ? `/api/users/${selectedUser.id}`
        : '/api/users';
      
      const method = selectedUser ? 'PUT' : 'POST';
      const payload = selectedUser 
        ? { ...formData, password: formData.password || undefined }
        : formData;

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const result = await response.json();

      if (result.success) {
        setShowAddModal(false);
        loadUsers();
      } else {
        alert(result.error || 'حدث خطأ في الحفظ');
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
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">إدارة المستخدمين</h1>
            <p className="text-gray-500">إدارة صلاحيات ودخول المستخدمين</p>
          </div>
          <Button onClick={handleOpenAddModal}>
            <Plus className="h-4 w-4 ml-2" />
            إضافة مستخدم
          </Button>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                قائمة المستخدمين
              </CardTitle>
              <div className="relative">
                <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="بحث..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pr-10 w-64"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-right p-3 font-medium">اسم المستخدم</th>
                    <th className="text-right p-3 font-medium">الاسم الكامل</th>
                    <th className="text-right p-3 font-medium">البريد الإلكتروني</th>
                    <th className="text-right p-3 font-medium">الهاتف</th>
                    <th className="text-right p-3 font-medium">الدور</th>
                    <th className="text-right p-3 font-medium">الحالة</th>
                    <th className="text-right p-3 font-medium">الإجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user) => (
                    <tr key={user.id} className="border-b hover:bg-gray-50">
                      <td className="p-3">{user.username}</td>
                      <td className="p-3">{user.full_name}</td>
                      <td className="p-3">{user.email || '-'}</td>
                      <td className="p-3">{user.phone || '-'}</td>
                      <td className="p-3">
                        <span className="flex items-center gap-1">
                          <Shield className="h-4 w-4" />
                          {user.role === 'admin' ? 'مدير النظام' : 'مستخدم'}
                        </span>
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-1 rounded-full text-xs ${
                          user.is_active 
                            ? 'bg-green-100 text-green-600' 
                            : 'bg-red-100 text-red-600'
                        }`}>
                          {user.is_active ? 'نشط' : 'غير نشط'}
                        </span>
                      </td>
                      <td className="p-3">
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleEdit(user)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          {user.username !== 'admin' && (
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleDelete(user.id)}
                            >
                              <Trash className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* نافذة إضافة/تعديل مستخدم */}
        {showAddModal && (
          <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in p-4">
            <Card className="w-full max-w-md shadow-2xl border-0 overflow-hidden rounded-2xl animate-slide-in">
              <CardHeader className="bg-gradient-to-r from-blue-500 to-blue-600 text-white p-6">
                <CardTitle className="text-xl flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  {selectedUser ? 'تعديل بيانات المستخدم' : 'إضافة مستخدم جديد'}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6 bg-gray-50">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700">اسم المستخدم <span className="text-rose-500">*</span></label>
                    <Input
                      value={formData.username}
                      onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                      placeholder="اسم المستخدم"
                      className="bg-white rounded-xl h-11 border-gray-200"
                      disabled={!!selectedUser}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700">كلمة المرور {selectedUser && <span className="text-gray-400">(اتركه فارغاً للإبقاء)</span>} {!selectedUser && <span className="text-rose-500">*</span>}</label>
                    <Input
                      type="password"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      placeholder="كلمة المرور"
                      className="bg-white rounded-xl h-11 border-gray-200"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700">الاسم الكامل <span className="text-rose-500">*</span></label>
                    <Input
                      value={formData.full_name}
                      onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                      placeholder="الاسم الكامل"
                      className="bg-white rounded-xl h-11 border-gray-200"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700">البريد الإلكتروني</label>
                    <Input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="البريد الإلكتروني"
                      className="bg-white rounded-xl h-11 border-gray-200"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700">الهاتف</label>
                    <Input
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="رقم الهاتف"
                      className="bg-white rounded-xl h-11 border-gray-200"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700">الدور</label>
                    <Select 
                      value={formData.role} 
                      onValueChange={(value) => setFormData({ ...formData, role: value })}
                    >
                      <SelectTrigger className="bg-white rounded-xl h-11 border-gray-200">
                        <SelectValue placeholder="اختر الدور" />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl shadow-lg border-0">
                        <SelectItem value="user">مستخدم</SelectItem>
                        <SelectItem value="admin">مدير النظام</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex gap-3 justify-end mt-6 pt-4 border-t border-gray-200">
                  <Button variant="outline" onClick={() => setShowAddModal(false)} className="rounded-xl px-6 h-11 font-medium text-gray-600 bg-white">
                    إلغاء
                  </Button>
                  <Button onClick={handleSubmit} className="rounded-xl px-8 h-11 font-medium bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-200">
                    {selectedUser ? 'تحديث المستخدم' : 'إضافة المستخدم'}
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