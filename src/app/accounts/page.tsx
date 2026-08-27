'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BookOpen, Plus, Edit, Trash2, Search, ChevronDown, ChevronRight, Folder, FolderOpen } from 'lucide-react';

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
            <div className="col-span-2 flex gap-2 justify-end">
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
    <div className="container mx-auto p-6" dir="rtl">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <BookOpen className="w-8 h-8" />
          دليل الحسابات
        </h1>
        <Button onClick={handleAddAccount} className="flex items-center gap-2">
          <Plus className="w-4 h-4" />
          إضافة حساب
        </Button>
      </div>

      {/* فلاتر البحث */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex gap-4 items-end flex-wrap">
            <div className="flex-1 min-w-[200px]">
              <label className="block text-sm font-medium mb-2">بحث</label>
              <div className="relative">
                <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="ابحث بالاسم أو الكود..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pr-10"
                />
              </div>
            </div>
            <div className="w-48">
              <label className="block text-sm font-medium mb-2">نوع الحساب</label>
              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger>
                  <SelectValue placeholder="جميع الأنواع" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">جميع الأنواع</SelectItem>
                  <SelectItem value="assets">أصول</SelectItem>
                  <SelectItem value="liabilities">خصوم</SelectItem>
                  <SelectItem value="equity">حقوق ملكية</SelectItem>
                  <SelectItem value="revenue">إيرادات</SelectItem>
                  <SelectItem value="expenses">مصروفات</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="w-48">
              <label className="block text-sm font-medium mb-2">طبيعة الحساب</label>
              <Select value={filterNature} onValueChange={setFilterNature}>
                <SelectTrigger>
                  <SelectValue placeholder="جميع الطبائع" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">جميع الطبائع</SelectItem>
                  <SelectItem value="debit">مدين</SelectItem>
                  <SelectItem value="credit">دائن</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* جدول الحسابات */}
      <Card>
        <CardHeader>
          <CardTitle>شجرة الحسابات</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="border rounded-lg">
            <div className="grid grid-cols-12 gap-2 p-3 bg-gray-50 font-medium border-b">
              <div className="col-span-2">الكود</div>
              <div className="col-span-3">اسم الحساب</div>
              <div className="col-span-2">النوع</div>
              <div className="col-span-2">الطبيعة</div>
              <div className="col-span-1 text-left">الرصيد</div>
              <div className="col-span-2 text-right">إجراءات</div>
            </div>
            <div>
              {filteredAccounts.map(account => renderAccountRow(account))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* نافذة إضافة/تعديل حساب */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle>{editingAccount ? 'تعديل حساب' : 'إضافة حساب جديد'}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">كود الحساب</label>
                <Input
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  placeholder="مثال: 1111"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">اسم الحساب</label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="اسم الحساب بالعربية"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">الاسم بالإنجليزية (اختياري)</label>
                <Input
                  value={formData.name_en}
                  onChange={(e) => setFormData({ ...formData, name_en: e.target.value })}
                  placeholder="Account name in English"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">الحساب الرئيسي (اختياري)</label>
                <Select value={formData.parent_id} onValueChange={(value) => setFormData({ ...formData, parent_id: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="اختر الحساب الرئيسي" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">بدون حساب رئيسي</SelectItem>
                    {allAccounts.map(acc => (
                      <SelectItem key={acc.id} value={acc.id.toString()}>
                        {acc.code} - {acc.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">نوع الحساب</label>
                <Select value={formData.account_type} onValueChange={(value) => setFormData({ ...formData, account_type: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="اختر نوع الحساب" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="assets">أصول</SelectItem>
                    <SelectItem value="liabilities">خصوم</SelectItem>
                    <SelectItem value="equity">حقوق ملكية</SelectItem>
                    <SelectItem value="revenue">إيرادات</SelectItem>
                    <SelectItem value="expenses">مصروفات</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">طبيعة الحساب</label>
                <Select value={formData.account_nature} onValueChange={(value) => setFormData({ ...formData, account_nature: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="اختر طبيعة الحساب" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="debit">مدين</SelectItem>
                    <SelectItem value="credit">دائن</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">الرصيد الافتتاحي</label>
                <Input
                  type="number"
                  value={formData.balance}
                  onChange={(e) => setFormData({ ...formData, balance: e.target.value })}
                  placeholder="0.00"
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  className="w-4 h-4"
                />
                <label htmlFor="isActive" className="text-sm font-medium">
                  نشط
                </label>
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