'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Building2, Plus, Edit, Trash2, Search } from 'lucide-react';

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
  const [searchTerm, setSearchTerm] = useState('');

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

  useEffect(() => {
    filterAccounts();
  }, [bankAccounts, searchTerm]);

  const fetchBankAccounts = async () => {
    try {
      const response = await fetch('/api/bank-accounts');
      const data = await response.json();
      setBankAccounts(data);
    } catch (error) {
      console.error('Error fetching bank accounts:', error);
    }
  };

  const fetchAccounts = async () => {
    try {
      const response = await fetch('/api/accounts');
      const data = await response.json();
      setAccounts(data);
    } catch (error) {
      console.error('Error fetching accounts:', error);
    }
  };

  const filterAccounts = () => {
    if (!searchTerm) {
      return bankAccounts;
    }
    return bankAccounts.filter(acc =>
      acc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      acc.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (acc.bank_name && acc.bank_name.toLowerCase().includes(searchTerm.toLowerCase()))
    );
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

  const filteredAccounts = filterAccounts();

  return (
    <div className="container mx-auto p-6" dir="rtl">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Building2 className="w-8 h-8" />
          الحسابات البنكية
        </h1>
        <Button onClick={handleAddAccount} className="flex items-center gap-2">
          <Plus className="w-4 h-4" />
          إضافة حساب بنكي
        </Button>
      </div>

      {/* فلتر البحث */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="relative">
            <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              placeholder="ابحث بالاسم أو الكود أو البنك..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pr-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* جدول الحسابات البنكية */}
      <Card>
        <CardHeader>
          <CardTitle>قائمة الحسابات البنكية</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-right p-3 font-medium">الكود</th>
                  <th className="text-right p-3 font-medium">الاسم</th>
                  <th className="text-right p-3 font-medium">البنك</th>
                  <th className="text-right p-3 font-medium">رقم الحساب</th>
                  <th className="text-right p-3 font-medium">الرصيد الافتتاحي</th>
                  <th className="text-right p-3 font-medium">الرصيد الحالي</th>
                  <th className="text-right p-3 font-medium">الحالة</th>
                  <th className="text-right p-3 font-medium">إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {filteredAccounts.map((account) => (
                  <tr key={account.id} className="border-b hover:bg-gray-50">
                    <td className="p-3 font-medium">{account.code}</td>
                    <td className="p-3">{account.name}</td>
                    <td className="p-3">{account.bank_name || '-'}</td>
                    <td className="p-3">{account.account_number || '-'}</td>
                    <td className="p-3">{account.opening_balance.toFixed(2)}</td>
                    <td className="p-3 font-medium">{account.current_balance.toFixed(2)}</td>
                    <td className="p-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${account.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                        {account.status === 'active' ? 'نشط' : 'غير نشط'}
                      </span>
                    </td>
                    <td className="p-3">
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleEditAccount(account)}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDeleteAccount(account.id)}
                        >
                          <Trash2 className="w-4 h-4 text-red-500" />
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

      {/* نافذة إضافة/تعديل */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle>{editingAccount ? 'تعديل حساب بنكي' : 'إضافة حساب بنكي جديد'}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">الكود</label>
                <Input
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  placeholder="مثال: BANK001"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">الاسم</label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="اسم الحساب"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">اسم البنك</label>
                <Input
                  value={formData.bank_name}
                  onChange={(e) => setFormData({ ...formData, bank_name: e.target.value })}
                  placeholder="اسم البنك"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">رقم الحساب</label>
                <Input
                  value={formData.account_number}
                  onChange={(e) => setFormData({ ...formData, account_number: e.target.value })}
                  placeholder="رقم الحساب"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">IBAN (اختياري)</label>
                <Input
                  value={formData.iban}
                  onChange={(e) => setFormData({ ...formData, iban: e.target.value })}
                  placeholder="رقم IBAN"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">الحساب المحاسبي (اختياري)</label>
                <Select value={formData.account_id} onValueChange={(value) => setFormData({ ...formData, account_id: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="اختر الحساب المحاسبي" />
                  </SelectTrigger>
                  <SelectContent>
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
                <label className="block text-sm font-medium mb-2">الرصيد الافتتاحي</label>
                <Input
                  type="number"
                  value={formData.opening_balance}
                  onChange={(e) => setFormData({ ...formData, opening_balance: e.target.value })}
                  placeholder="0.00"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">الحالة</label>
                <Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="اختر الحالة" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">نشط</SelectItem>
                    <SelectItem value="inactive">غير نشط</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setShowAddModal(false)}>
                  إلغاء
                </Button>
                <Button onClick={handleSubmit}>
                  {editingAccount ? 'تحديث' : 'إضافة'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}