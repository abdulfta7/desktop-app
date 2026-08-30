'use client';

import { useState, useEffect } from 'react';
import { Layout } from '@/components/layout/layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BookOpen, Plus, Edit, Trash2, Search, ChevronDown, ChevronRight, Folder, FolderOpen, Layers } from 'lucide-react';

interface Account {
  id: number;
  code: string;
  name: string;
  name_en?: string;
  parent_id?: number;
  account_type: string;
  account_nature: string;
  balance: number;
  is_active: number;
  level: number;
  children?: Account[];
}

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [filteredAccounts, setFilteredAccounts] = useState<Account[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [expandedAccounts, setExpandedAccounts] = useState<Set<number>>(new Set());
  
  // فلاتر
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<string>('');
  const [filterNature, setFilterNature] = useState<string>('');

  // نموذج الإضافة/التعديل
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    name_en: '',
    parent_id: '',
    account_type: '',
    account_nature: '',
    balance: '',
    is_active: true
  });

  useEffect(() => {
    fetchAccounts();
  }, []);

  useEffect(() => {
    filterAccounts();
  }, [accounts, searchTerm, filterType, filterNature]);

  const fetchAccounts = async () => {
    try {
      const response = await fetch('/api/accounts');
      const flatAccounts = await response.json();
      const tree = buildAccountTree(flatAccounts);
      setAccounts(tree);
    } catch (error) {
      console.error('Error fetching accounts:', error);
    }
  };

  const buildAccountTree = (flatAccounts: Account[]): Account[] => {
    const map = new Map<number, Account>();
    const roots: Account[] = [];

    // إنشاء الخريطة
    flatAccounts.forEach(account => {
      map.set(account.id, { ...account, children: [] });
    });

    // بناء الشجرة
    flatAccounts.forEach(account => {
      const node = map.get(account.id)!;
      if (account.parent_id && map.has(account.parent_id)) {
        map.get(account.parent_id)!.children!.push(node);
      } else {
        roots.push(node);
      }
    });

    return roots;
  };

  const filterAccounts = () => {
    if (!searchTerm && !filterType && !filterNature) {
      setFilteredAccounts(accounts);
      return;
    }

    const filter = (accs: Account[]): Account[] => {
      return accs.filter(acc => {
        const matchesSearch = !searchTerm || 
          acc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          acc.code.toLowerCase().includes(searchTerm.toLowerCase());
        
        const matchesType = !filterType || acc.account_type === filterType;
        const matchesNature = !filterNature || acc.account_nature === filterNature;

        if (matchesSearch && matchesType && matchesNature) return true;

        // التحقق من الأبناء
        if (acc.children && acc.children.length > 0) {
          const filteredChildren = filter(acc.children);
          if (filteredChildren.length > 0) {
            acc.children = filteredChildren;
            return true;
          }
        }

        return false;
      });
    };

    setFilteredAccounts(filter(accounts));
  };

  const toggleExpand = (accountId: number) => {
    const newExpanded = new Set(expandedAccounts);
    if (newExpanded.has(accountId)) {
      newExpanded.delete(accountId);
    } else {
      newExpanded.add(accountId);
    }
    setExpandedAccounts(newExpanded);
  };

  const handleAddAccount = () => {
    setEditingAccount(null);
    setFormData({
      code: '',
      name: '',
      name_en: '',
      parent_id: '',
      account_type: '',
      account_nature: '',
      balance: '',
      is_active: true
    });
    setShowAddModal(true);
  };

  const handleEditAccount = (account: Account) => {
    setEditingAccount(account);
    setFormData({
      code: account.code,
      name: account.name,
      name_en: account.name_en || '',
      parent_id: account.parent_id?.toString() || '',
      account_type: account.account_type,
      account_nature: account.account_nature,
      balance: account.balance.toString(),
      is_active: account.is_active === 1
    });
    setShowAddModal(true);
  };

  const handleDeleteAccount = async (accountId: number) => {
    if (!confirm('هل أنت متأكد من حذف هذا الحساب؟')) return;

    try {
      const response = await fetch(`/api/accounts/${accountId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        fetchAccounts();
      }
    } catch (error) {
      console.error('Error deleting account:', error);
    }
  };

  const handleSubmit = async () => {
    try {
      const url = editingAccount 
        ? `/api/accounts/${editingAccount.id}`
        : '/api/accounts';
      
      const method = editingAccount ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          parent_id: formData.parent_id ? parseInt(formData.parent_id) : null,
          balance: parseFloat(formData.balance) || 0
        })
      });

      if (response.ok) {
        setShowAddModal(false);
        fetchAccounts();
      }
    } catch (error) {
      console.error('Error saving account:', error);
    }
  };

  const flattenAccounts = (accs: Account[]): Account[] => {
    let result: Account[] = [];
    accs.forEach(acc => {
      result.push(acc);
      if (acc.children && acc.children.length > 0) {
        result = result.concat(flattenAccounts(acc.children));
      }
    });
    return result;
  };

  const allAccounts = flattenAccounts(accounts);

  const getAccountTypeLabel = (type: string) => {
    const labels: { [key: string]: string } = {
      'assets': 'أصول',
      'liabilities': 'خصوم',
      'equity': 'حقوق ملكية',
      'revenue': 'إيرادات',
      'expenses': 'مصروفات'
    };
    return labels[type] || type;
  };

  const getAccountNatureLabel = (nature: string) => {
    const labels: { [key: string]: string } = {
      'debit': 'مدين',
      'credit': 'دائن'
    };
    return labels[nature] || nature;
  };

  const getAccountTypeColor = (type: string) => {
    const colors: { [key: string]: string } = {
      'assets': 'bg-blue-100 text-blue-800',
      'liabilities': 'bg-red-100 text-red-800',
      'equity': 'bg-green-100 text-green-800',
      'revenue': 'bg-purple-100 text-purple-800',
      'expenses': 'bg-orange-100 text-orange-800'
    };
    return colors[type] || 'bg-gray-100 text-gray-800';
  };

  const renderAccountRow = (account: Account, level: number = 0) => {
    const hasChildren = account.children && account.children.length > 0;
    const isExpanded = expandedAccounts.has(account.id);

    return (
      <div key={account.id}>
        <div className="flex items-center hover:bg-gray-50 border-b">
          <div className="flex items-center gap-2 p-3" style={{ marginRight: `${level * 20}px` }}>
            {hasChildren ? (
              <button
                onClick={() => toggleExpand(account.id)}
                className="p-1 hover:bg-gray-200 rounded"
              >
                {isExpanded ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
              </button>
            ) : (
              <div className="w-6" />
            )}
            {hasChildren ? (
              isExpanded ? (
                <FolderOpen className="w-4 h-4 text-yellow-500" />
              ) : (
                <Folder className="w-4 h-4 text-yellow-500" />
              )
            ) : (
              <div className="w-4 h-4 border-l-2 border-gray-400" />
            )}
          </div>
          
          <div className="flex-1 grid grid-cols-12 gap-2 items-center p-3">
            <div className="col-span-2 font-medium">{account.code}</div>
            <div className="col-span-3">{account.name}</div>
            <div className="col-span-2">
              <span className={`px-2 py-1 rounded-full text-xs font-medium ${getAccountTypeColor(account.account_type)}`}>
                {getAccountTypeLabel(account.account_type)}
              </span>
            </div>
            <div className="col-span-2 text-sm">{getAccountNatureLabel(account.account_nature)}</div>
            <div className="col-span-1 text-left">{account.balance.toFixed(2)}</div>
            <div className="col-span-2 flex gap-2 justify-end opacity-0 group-hover:opacity-100 transition-opacity">
              <Button
                size="sm"
                variant="ghost"
                className="text-blue-500 hover:bg-blue-50 hover:text-blue-700 h-8 w-8 p-0 rounded-lg shadow-sm border border-transparent hover:border-blue-200"
                onClick={() => handleEditAccount(account)}
              >
                <Edit className="w-4 h-4" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="text-rose-500 hover:bg-rose-50 hover:text-rose-700 h-8 w-8 p-0 rounded-lg shadow-sm border border-transparent hover:border-rose-200"
                onClick={() => handleDeleteAccount(account.id)}
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
        
        {hasChildren && isExpanded && (
          <div>
            {account.children!.map(child => renderAccountRow(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <Layout>
      <div className="space-y-6 animate-fade-in p-2">
        {/* Header Section */}
        <div className="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3 text-gray-800">
              <div className="bg-amber-100 p-2 rounded-xl">
                <BookOpen className="w-8 h-8 text-amber-600" />
              </div>
              <span className="text-gradient">دليل الحسابات</span>
            </h1>
            <p className="text-gray-500 mt-1 mr-14">إدارة شجرة الحسابات المالية وتصنيفاتها</p>
          </div>
          <Button onClick={handleAddAccount} className="flex items-center gap-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 shadow-md hover:shadow-lg transition-all rounded-xl px-6 py-5 h-auto text-base">
            <Plus className="w-5 h-5 ml-1" />
            إضافة حساب جديد
          </Button>
        </div>

      {/* فلاتر البحث */}
      <Card className="card-premium border-0 bg-white/80 backdrop-blur-sm">
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4 items-end">
            <div className="flex-1 w-full">
              <label className="block text-sm font-medium text-gray-600 mb-2">البحث الذكي</label>
              <div className="relative group">
                <Search className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 group-hover:text-primary-500 transition-colors" />
                <Input
                  placeholder="ابحث باسم أو كود الحساب..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pr-12 h-12 bg-gray-50 border-gray-200 focus:bg-white rounded-xl transition-all shadow-sm"
                />
              </div>
            </div>
            <div className="w-full md:w-56">
              <label className="block text-sm font-medium text-gray-600 mb-2">نوع الحساب</label>
              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger className="h-12 bg-gray-50 border-gray-200 rounded-xl shadow-sm">
                  <SelectValue placeholder="جميع الأنواع" />
                </SelectTrigger>
                <SelectContent className="rounded-xl shadow-lg border-0">
                  <SelectItem value="all_types">جميع الأنواع</SelectItem>
                  <SelectItem value="assets">أصول</SelectItem>
                  <SelectItem value="liabilities">خصوم</SelectItem>
                  <SelectItem value="equity">حقوق ملكية</SelectItem>
                  <SelectItem value="revenue">إيرادات</SelectItem>
                  <SelectItem value="expenses">مصروفات</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="w-full md:w-56">
              <label className="block text-sm font-medium text-gray-600 mb-2">طبيعة الحساب</label>
              <Select value={filterNature} onValueChange={setFilterNature}>
                <SelectTrigger className="h-12 bg-gray-50 border-gray-200 rounded-xl shadow-sm">
                  <SelectValue placeholder="جميع الطبائع" />
                </SelectTrigger>
                <SelectContent className="rounded-xl shadow-lg border-0">
                  <SelectItem value="all_natures">جميع الطبائع</SelectItem>
                  <SelectItem value="debit">مدين</SelectItem>
                  <SelectItem value="credit">دائن</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* جدول الحسابات */}
      <Card className="card-premium overflow-hidden border-0">
        <CardHeader className="bg-gray-50/50 border-b border-gray-100 py-4">
          <CardTitle className="text-lg font-semibold text-gray-700 flex items-center gap-2">
            <Layers className="w-5 h-5 text-gray-400" />
            شجرة الحسابات
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="bg-white">
            <div className="grid grid-cols-12 gap-2 p-4 bg-gray-50/80 font-medium border-b text-gray-600 text-sm">
              <div className="col-span-2">الكود</div>
              <div className="col-span-3">اسم الحساب</div>
              <div className="col-span-2">النوع</div>
              <div className="col-span-2">الطبيعة</div>
              <div className="col-span-1 text-left">الرصيد</div>
              <div className="col-span-2 text-right">إجراءات</div>
            </div>
            <div className="divide-y divide-gray-100">
              {filteredAccounts.map(account => renderAccountRow(account))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* نافذة إضافة/تعديل حساب */}
      {showAddModal && (
        <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in p-4">
          <Card className="w-full max-w-xl shadow-2xl border-0 overflow-hidden rounded-2xl animate-slide-in">
            <CardHeader className="bg-gradient-to-r from-amber-500 to-amber-600 text-white p-6">
              <CardTitle className="text-xl flex items-center gap-2">
                <Plus className="w-5 h-5" />
                {editingAccount ? 'تعديل بيانات الحساب' : 'إضافة حساب جديد'}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 bg-gray-50 max-h-[75vh] overflow-y-auto custom-scrollbar">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700">كود الحساب</label>
                  <Input
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    placeholder="مثال: 1111"
                    className="bg-white rounded-xl h-11 border-gray-200 ltr"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700">الرصيد الافتتاحي</label>
                  <Input
                    type="number"
                    value={formData.balance}
                    onChange={(e) => setFormData({ ...formData, balance: e.target.value })}
                    placeholder="0.00"
                    className="bg-white rounded-xl h-11 border-gray-200"
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <label className="text-sm font-semibold text-gray-700">اسم الحساب (عربي)</label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="اسم الحساب بالعربية"
                    className="bg-white rounded-xl h-11 border-gray-200"
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <label className="text-sm font-semibold text-gray-700">الاسم بالإنجليزية (اختياري)</label>
                  <Input
                    value={formData.name_en}
                    onChange={(e) => setFormData({ ...formData, name_en: e.target.value })}
                    placeholder="Account name in English"
                    className="bg-white rounded-xl h-11 border-gray-200 ltr"
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <label className="text-sm font-semibold text-gray-700">الحساب الرئيسي</label>
                  <Select value={formData.parent_id} onValueChange={(value) => setFormData({ ...formData, parent_id: value })}>
                    <SelectTrigger className="bg-white rounded-xl h-11 border-gray-200">
                      <SelectValue placeholder="اختر الحساب الرئيسي (إن وجد)" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl shadow-lg border-0 max-h-60">
                      <SelectItem value="none">بدون حساب رئيسي</SelectItem>
                      {allAccounts.map(acc => (
                        <SelectItem key={acc.id} value={acc.id.toString()}>
                          {acc.code} - {acc.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700">نوع الحساب</label>
                  <Select value={formData.account_type} onValueChange={(value) => setFormData({ ...formData, account_type: value })}>
                    <SelectTrigger className="bg-white rounded-xl h-11 border-gray-200">
                      <SelectValue placeholder="اختر النوع" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl shadow-lg border-0">
                      <SelectItem value="assets">أصول</SelectItem>
                      <SelectItem value="liabilities">خصوم</SelectItem>
                      <SelectItem value="equity">حقوق ملكية</SelectItem>
                      <SelectItem value="revenue">إيرادات</SelectItem>
                      <SelectItem value="expenses">مصروفات</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700">طبيعة الحساب</label>
                  <Select value={formData.account_nature} onValueChange={(value) => setFormData({ ...formData, account_nature: value })}>
                    <SelectTrigger className="bg-white rounded-xl h-11 border-gray-200">
                      <SelectValue placeholder="اختر الطبيعة" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl shadow-lg border-0">
                      <SelectItem value="debit">مدين</SelectItem>
                      <SelectItem value="credit">دائن</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center gap-3 md:col-span-2 bg-white p-4 rounded-xl border border-gray-200 mt-2">
                  <input
                    type="checkbox"
                    id="isActive"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    className="w-5 h-5 text-amber-600 rounded focus:ring-amber-500 border-gray-300"
                  />
                  <label htmlFor="isActive" className="text-sm font-bold text-gray-700 cursor-pointer">
                    حساب نشط (يمكن استخدامه في القيود)
                  </label>
                </div>
              </div>
              <div className="flex gap-3 justify-end mt-8 pt-6 border-t border-gray-200">
                <Button variant="outline" onClick={() => setShowAddModal(false)} className="rounded-xl px-6 h-11 font-medium text-gray-600 bg-white">
                  إلغاء
                </Button>
                <Button onClick={handleSubmit} className="rounded-xl px-8 h-11 font-medium bg-amber-600 hover:bg-amber-700 text-white shadow-md shadow-amber-200">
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