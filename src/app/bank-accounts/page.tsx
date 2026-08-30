'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Layout } from '@/components/layout/layout';
import { Building2, Plus, Edit, Trash2, Search, Filter, Check } from 'lucide-react';

interface BankAccount {
  id: number;
  code: string;
  name: string;
  bank_name?: string;
  account_number?: string;
  iban?: string;
  account_id?: number;
  opening_balance: number;
  current_balance: number;
  status: string;
  created_at: string;
}

interface Account {
  id: number;
  code: string;
  name: string;
}

export default function BankAccountsPage() {
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingAccount, setEditingAccount] = useState<BankAccount | null>(null);
  
  // فلاتر
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('');

  const [formData, setFormData] = useState({
    code: '',
    name: '',
    bank_name: '',
    account_number: '',
    iban: '',
    account_id: '',
    opening_balance: '',
    status: 'active'
  });

  useEffect(() => {
    fetchBankAccounts();
    fetchAccounts();
  }, []);

  const fetchBankAccounts = async () => {
    try {
      const response = await fetch('/api/bank-accounts');
      const result = await response.json();
      if (result.success) {
        setBankAccounts(result.data || []);
      } else {
        console.error('Error fetching bank accounts:', result.error);
        setBankAccounts([]);
      }
    } catch (error) {
      console.error('Error fetching bank accounts:', error);
      setBankAccounts([]);
    }
  };

  const fetchAccounts = async () => {
    try {
      const response = await fetch('/api/accounts');
      const result = await response.json();
      if (result.success) {
        setAccounts(result.data || []);
      } else {
        console.error('Error fetching accounts:', result.error);
        setAccounts([]);
      }
    } catch (error) {
      console.error('Error fetching accounts:', error);
      setAccounts([]);
    }
  };

  const filterBankAccounts = () => {
    return bankAccounts.filter(acc => {
      const matchesSearch = !searchTerm || 
        acc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        acc.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (acc.bank_name && acc.bank_name.toLowerCase().includes(searchTerm.toLowerCase()));
      
      const matchesStatus = !filterStatus || acc.status === filterStatus;

      return matchesSearch && matchesStatus;
    });
  };

  const handleAddAccount = () => {
    setEditingAccount(null);
    setFormData({
      code: '',
      name: '',
      bank_name: '',
      account_number: '',
      iban: '',
      account_id: '',
      opening_balance: '',
      status: 'active'
    });
    setShowAddModal(true);
  };

  const handleEditAccount = (account: BankAccount) => {
    setEditingAccount(account);
    setFormData({
      code: account.code,
      name: account.name,
      bank_name: account.bank_name || '',
      account_number: account.account_number || '',
      iban: account.iban || '',
      account_id: account.account_id?.toString() || '',
      opening_balance: account.opening_balance.toString(),
      status: account.status
    });
    setShowAddModal(true);
  };

  const handleDeleteAccount = async (accountId: number) => {
    if (!confirm('هل أنت متأكد من حذف هذا الحساب البنكي؟')) return;

    try {
      const response = await fetch(`/api/bank-accounts/${accountId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        fetchBankAccounts();
      }
    } catch (error) {
      console.error('Error deleting bank account:', error);
    }
  };

  const handleSubmit = async () => {
    try {
      const url = editingAccount 
        ? `/api/bank-accounts/${editingAccount.id}`
        : '/api/bank-accounts';
      
      const method = editingAccount ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          account_id: formData.account_id ? parseInt(formData.account_id) : null,
          opening_balance: parseFloat(formData.opening_balance) || 0
        })
      });

      if (response.ok) {
        setShowAddModal(false);
        fetchBankAccounts();
      }
    } catch (error) {
      console.error('Error saving bank account:', error);
    }
  };

  const filteredAccounts = filterBankAccounts();

  return (
    <Layout>
      <div className="space-y-6 animate-fade-in p-2">
        {/* Header Section */}
        <div className="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3 text-gray-800">
              <div className="bg-cyan-100 p-2 rounded-xl">
                <Building2 className="w-8 h-8 text-cyan-600" />
              </div>
              <span className="text-gradient">الحسابات البنكية</span>
            </h1>
            <p className="text-gray-500 mt-1 mr-14">إدارة حسابات الشركة في البنوك والأرصدة</p>
          </div>
          <Button onClick={handleAddAccount} className="flex items-center gap-2 bg-gradient-to-r from-cyan-500 to-cyan-600 hover:from-cyan-600 hover:to-cyan-700 shadow-md hover:shadow-lg transition-all rounded-xl px-6 py-5 h-auto text-base">
            <Plus className="h-5 w-5 ml-2" />
            إضافة حساب بنكي
          </Button>
        </div>

        {/* فلاتر البحث */}
        <Card className="card-premium border-0 bg-white/80 backdrop-blur-sm">
          <CardHeader className="bg-gray-50/50 border-b border-gray-100 py-4">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-lg font-semibold text-gray-700">
                <Filter className="h-5 w-5 text-gray-400" />
                سجل الحسابات
              </CardTitle>
              <div className="flex items-center gap-3">
                <div className="relative group">
                  <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400 group-hover:text-cyan-500 transition-colors" />
                  <Input
                    placeholder="بحث باسم الحساب أو البنك..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pr-10 w-64 bg-gray-50 border-gray-200 focus:bg-white rounded-xl transition-all shadow-sm"
                  />
                </div>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="w-48 bg-gray-50 border-gray-200 rounded-xl">
                    <SelectValue placeholder="كل الحالات" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">كل الحالات</SelectItem>
                    <SelectItem value="active">نشط</SelectItem>
                    <SelectItem value="inactive">غير نشط</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-right">
                <thead className="bg-gray-50/80 text-gray-600 font-medium">
                  <tr>
                    <th className="px-6 py-4 rounded-tr-lg">الكود</th>
                    <th className="px-6 py-4">اسم الحساب</th>
                    <th className="px-6 py-4">تفاصيل البنك</th>
                    <th className="px-6 py-4">الرصيد الافتتاحي</th>
                    <th className="px-6 py-4">الرصيد الحالي</th>
                    <th className="px-6 py-4">الحالة</th>
                    <th className="px-6 py-4 rounded-tl-lg text-center">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {filteredAccounts.map((account) => (
                    <tr key={account.id} className="hover:bg-cyan-50/30 transition-colors group">
                      <td className="px-6 py-4 font-semibold text-gray-800">{account.code}</td>
                      <td className="px-6 py-4">
                        <div className="font-medium text-gray-900">{account.name}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-medium text-gray-800">{account.bank_name || '-'}</div>
                        {account.account_number && (
                          <div className="text-xs text-gray-500 mt-1">ح/ {account.account_number}</div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-gray-500">
                        {account.opening_balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="px-6 py-4 font-bold text-gray-900 text-lg">
                        {account.current_balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-sm font-normal text-gray-500">ج.م</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 w-fit border ${
                          account.status === 'active' 
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-200' 
                            : 'bg-rose-100 text-rose-800 border-rose-200'
                        }`}>
                          {account.status === 'active' && <Check className="w-3 h-3" />}
                          {account.status === 'active' ? 'نشط' : 'غير نشط'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <div className="flex justify-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleEditAccount(account)}
                            title="تعديل"
                            className="hover:bg-cyan-50 hover:text-cyan-600 hover:border-cyan-200"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleDeleteAccount(account.id)}
                            title="حذف"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredAccounts.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-6 py-8 text-center text-gray-500">
                        لا توجد حسابات بنكية مطابقة للبحث
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* نافذة إضافة/تعديل */}
        {showAddModal && (
          <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in p-4">
            <Card className="w-full max-w-2xl shadow-2xl border-0 overflow-hidden rounded-2xl animate-slide-in">
              <CardHeader className="bg-gradient-to-r from-cyan-500 to-cyan-600 text-white p-6">
                <CardTitle className="text-xl flex items-center gap-2">
                  <Building2 className="w-5 h-5" />
                  {editingAccount ? 'تعديل حساب بنكي' : 'إضافة حساب بنكي جديد'}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6 bg-gray-50 max-h-[75vh] overflow-y-auto custom-scrollbar">
                <div className="space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-2 text-gray-700">الكود</label>
                      <Input
                        value={formData.code}
                        onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                        placeholder="مثال: BANK001"
                        className="bg-white rounded-xl h-11 border-gray-200"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2 text-gray-700">الحالة</label>
                      <Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value })}>
                        <SelectTrigger className="bg-white rounded-xl h-11 border-gray-200">
                          <SelectValue placeholder="اختر الحالة" />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl shadow-lg border-0">
                          <SelectItem value="active">نشط</SelectItem>
                          <SelectItem value="inactive">غير نشط</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium mb-2 text-gray-700">اسم الحساب (للعرض في النظام)</label>
                      <Input
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="مثال: حساب البنك الأهلي الجاري"
                        className="bg-white rounded-xl h-11 border-gray-200"
                      />
                    </div>
                  </div>
                  
                  <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm space-y-4">
                    <h3 className="font-semibold text-gray-800 border-b border-gray-100 pb-3">بيانات البنك الأساسية</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                      <div>
                        <label className="block text-sm font-medium mb-2 text-gray-700">اسم البنك</label>
                        <Input
                          value={formData.bank_name}
                          onChange={(e) => setFormData({ ...formData, bank_name: e.target.value })}
                          placeholder="مثال: البنك الأهلي المصري"
                          className="bg-white rounded-xl h-11 border-gray-200"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-2 text-gray-700">رقم الحساب</label>
                        <Input
                          value={formData.account_number}
                          onChange={(e) => setFormData({ ...formData, account_number: e.target.value })}
                          placeholder="رقم الحساب البنكي"
                          className="bg-white rounded-xl h-11 border-gray-200 text-left font-mono"
                          dir="ltr"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium mb-2 text-gray-700">IBAN (اختياري)</label>
                        <Input
                          value={formData.iban}
                          onChange={(e) => setFormData({ ...formData, iban: e.target.value })}
                          placeholder="EG0000..."
                          className="bg-white rounded-xl h-11 border-gray-200 text-left font-mono"
                          dir="ltr"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-2 text-gray-700">الحساب المحاسبي (اختياري)</label>
                      <Select value={formData.account_id} onValueChange={(value) => setFormData({ ...formData, account_id: value })}>
                        <SelectTrigger className="bg-white rounded-xl h-11 border-gray-200">
                          <SelectValue placeholder="اختر الحساب المحاسبي" />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl shadow-lg border-0">
                          <SelectItem value="">بدون حساب محاسبي</SelectItem>
                          {accounts.map(acc => (
                            <SelectItem key={acc.id} value={acc.id.toString()}>
                              {acc.code} - {acc.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2 text-gray-700">الرصيد الافتتاحي</label>
                      <Input
                        type="number"
                        value={formData.opening_balance}
                        onChange={(e) => setFormData({ ...formData, opening_balance: e.target.value })}
                        placeholder="0.00"
                        className="bg-white rounded-xl h-11 border-gray-200 text-lg font-semibold text-cyan-700"
                      />
                    </div>
                  </div>
                </div>
                <div className="flex gap-3 justify-end mt-8 pt-6 border-t border-gray-200">
                  <Button variant="outline" onClick={() => setShowAddModal(false)} className="rounded-xl px-6 h-11 font-medium text-gray-600 bg-white">
                    إلغاء
                  </Button>
                  <Button 
                    onClick={handleSubmit} 
                    disabled={!formData.code || !formData.name}
                    className="rounded-xl px-8 h-11 font-medium bg-cyan-600 hover:bg-cyan-700 text-white shadow-md shadow-cyan-200"
                  >
                    {editingAccount ? 'تحديث الحساب' : 'إضافة الحساب'}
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