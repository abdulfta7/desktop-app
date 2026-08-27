'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DollarSign, Plus, Check, Trash2, Search, Filter } from 'lucide-react';

interface Expense {
  id: number;
  code: string;
  expense_type_id: number;
  expense_type_name: string;
  expense_type_code: string;
  amount: number;
  payment_method: string;
  cash_account_id?: number;
  cash_account_name?: string;
  bank_account_id?: number;
  bank_account_name?: string;
  date: string;
  description?: string;
  reference?: string;
  notes?: string;
  status: string;
  created_at: string;
}

interface ExpenseType {
  id: number;
  code: string;
  name: string;
}

interface CashAccount {
  id: number;
  code: string;
  name: string;
}

interface BankAccount {
  id: number;
  code: string;
  name: string;
}

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [expenseTypes, setExpenseTypes] = useState<ExpenseType[]>([]);
  const [cashAccounts, setCashAccounts] = useState<CashAccount[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  
  // فلاتر
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('');

  // نموذج إضافة مصروف
  const [newExpense, setNewExpense] = useState({
    code: '',
    expense_type_id: '',
    amount: '',
    payment_method: 'cash',
    cash_account_id: '',
    bank_account_id: '',
    date: new Date().toISOString().split('T')[0],
    description: '',
    reference: '',
    notes: ''
  });

  useEffect(() => {
    fetchExpenses();
    fetchExpenseTypes();
    fetchCashAccounts();
    fetchBankAccounts();
  }, []);

  useEffect(() => {
    filterExpenses();
  }, [expenses, searchTerm, filterStatus]);

  const fetchExpenses = async () => {
    try {
      const response = await fetch('/api/expenses');
      const data = await response.json();
      setExpenses(data);
    } catch (error) {
      console.error('Error fetching expenses:', error);
    }
  };

  const fetchExpenseTypes = async () => {
    try {
      const response = await fetch('/api/expense-types');
      const data = await response.json();
      setExpenseTypes(data);
    } catch (error) {
      console.error('Error fetching expense types:', error);
    }
  };

  const fetchCashAccounts = async () => {
    try {
      const response = await fetch('/api/cash-accounts');
      const data = await response.json();
      setCashAccounts(data);
    } catch (error) {
      console.error('Error fetching cash accounts:', error);
    }
  };

  const fetchBankAccounts = async () => {
    try {
      const response = await fetch('/api/bank-accounts');
      const data = await response.json();
      setBankAccounts(data);
    } catch (error) {
      console.error('Error fetching bank accounts:', error);
    }
  };

  const filterExpenses = () => {
    if (!searchTerm && !filterStatus) {
      return expenses;
    }

    return expenses.filter(exp => {
      const matchesSearch = !searchTerm || 
        exp.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        exp.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        exp.expense_type_name.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesStatus = !filterStatus || exp.status === filterStatus;

      return matchesSearch && matchesStatus;
    });
  };

  const handleAddExpense = () => {
    const nextCode = `EXP${Date.now()}`;
    setNewExpense({
      code: nextCode,
      expense_type_id: '',
      amount: '',
      payment_method: 'cash',
      cash_account_id: '',
      bank_account_id: '',
      date: new Date().toISOString().split('T')[0],
      description: '',
      reference: '',
      notes: ''
    });
    setShowAddModal(true);
  };

  const handleSubmit = async () => {
    try {
      const response = await fetch('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newExpense,
          expense_type_id: parseInt(newExpense.expense_type_id),
          cash_account_id: newExpense.cash_account_id ? parseInt(newExpense.cash_account_id) : null,
          bank_account_id: newExpense.bank_account_id ? parseInt(newExpense.bank_account_id) : null,
          amount: parseFloat(newExpense.amount)
        })
      });

      if (response.ok) {
        setShowAddModal(false);
        fetchExpenses();
      }
    } catch (error) {
      console.error('Error creating expense:', error);
    }
  };

  const handleApproveExpense = async (expenseId: number) => {
    if (!confirm('هل أنت متأكد من اعتماد هذا المصروف؟')) return;

    try {
      const response = await fetch(`/api/expenses/${expenseId}`, {
        method: 'POST'
      });

      if (response.ok) {
        fetchExpenses();
      }
    } catch (error) {
      console.error('Error approving expense:', error);
    }
  };

  const handleDeleteExpense = async (expenseId: number) => {
    if (!confirm('هل أنت متأكد من حذف هذا المصروف؟')) return;

    try {
      const response = await fetch(`/api/expenses/${expenseId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        fetchExpenses();
      }
    } catch (error) {
      console.error('Error deleting expense:', error);
    }
  };

  const getStatusColor = (status: string) => {
    const colors: { [key: string]: string } = {
      'pending': 'bg-yellow-100 text-yellow-800',
      'approved': 'bg-green-100 text-green-800',
      'rejected': 'bg-red-100 text-red-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const getStatusLabel = (status: string) => {
    const labels: { [key: string]: string } = {
      'pending': 'معلق',
      'approved': 'معتمد',
      'rejected': 'مرفوض'
    };
    return labels[status] || status;
  };

  const filteredExpenses = filterExpenses();

  return (
    <div className="container mx-auto p-6" dir="rtl">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <DollarSign className="w-8 h-8" />
          المصروفات
        </h1>
        <Button onClick={handleAddExpense} className="flex items-center gap-2">
          <Plus className="w-4 h-4" />
          مصروف جديد
        </Button>
      </div>

      {/* فلاتر البحث */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex gap-4 items-end">
            <div className="flex-1">
              <label className="block text-sm font-medium mb-2">بحث</label>
              <div className="relative">
                <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="ابحث بالكود أو الوصف..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pr-10"
                />
              </div>
            </div>
            <div className="w-48">
              <label className="block text-sm font-medium mb-2">الحالة</label>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger>
                  <SelectValue placeholder="كل الحالات" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">كل الحالات</SelectItem>
                  <SelectItem value="pending">معلق</SelectItem>
                  <SelectItem value="approved">معتمد</SelectItem>
                  <SelectItem value="rejected">مرفوض</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* جدول المصروفات */}
      <Card>
        <CardHeader>
          <CardTitle>قائمة المصروفات</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-right p-3 font-medium">الكود</th>
                  <th className="text-right p-3 font-medium">التاريخ</th>
                  <th className="text-right p-3 font-medium">نوع المصروف</th>
                  <th className="text-right p-3 font-medium">الوصف</th>
                  <th className="text-right p-3 font-medium">طريقة الدفع</th>
                  <th className="text-right p-3 font-medium">المبلغ</th>
                  <th className="text-right p-3 font-medium">الحالة</th>
                  <th className="text-right p-3 font-medium">إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {filteredExpenses.map((expense) => (
                  <tr key={expense.id} className="border-b hover:bg-gray-50">
                    <td className="p-3 font-medium">{expense.code}</td>
                    <td className="p-3">
                      {new Date(expense.date).toLocaleDateString('ar-EG')}
                    </td>
                    <td className="p-3">
                      <div className="font-medium">{expense.expense_type_name}</div>
                      <div className="text-sm text-gray-500">{expense.expense_type_code}</div>
                    </td>
                    <td className="p-3">{expense.description || '-'}</td>
                    <td className="p-3">
                      {expense.payment_method === 'cash' ? 'نقدي' : 'بنكي'}
                      {expense.cash_account_name && (
                        <div className="text-sm text-gray-500">{expense.cash_account_name}</div>
                      )}
                      {expense.bank_account_name && (
                        <div className="text-sm text-gray-500">{expense.bank_account_name}</div>
                      )}
                    </td>
                    <td className="p-3 font-medium">{expense.amount.toFixed(2)}</td>
                    <td className="p-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(expense.status)}`}>
                        {getStatusLabel(expense.status)}
                      </span>
                    </td>
                    <td className="p-3">
                      <div className="flex gap-2">
                        {expense.status === 'pending' && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleApproveExpense(expense.id)}
                            title="اعتماد"
                          >
                            <Check className="w-4 h-4 text-green-600" />
                          </Button>
                        )}
                        {expense.status === 'pending' && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDeleteExpense(expense.id)}
                            title="حذف"
                          >
                            <Trash2 className="w-4 h-4 text-red-500" />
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

      {/* نافذة إضافة مصروف */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle>إضافة مصروف جديد</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">الكود</label>
                <Input
                  value={newExpense.code}
                  onChange={(e) => setNewExpense({ ...newExpense, code: e.target.value })}
                  placeholder="كود المصروف"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">نوع المصروف</label>
                <Select 
                  value={newExpense.expense_type_id} 
                  onValueChange={(value) => setNewExpense({ ...newExpense, expense_type_id: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="اختر نوع المصروف" />
                  </SelectTrigger>
                  <SelectContent>
                    {expenseTypes.map(et => (
                      <SelectItem key={et.id} value={et.id.toString()}>
                        {et.code} - {et.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">التاريخ</label>
                <Input
                  type="date"
                  value={newExpense.date}
                  onChange={(e) => setNewExpense({ ...newExpense, date: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">المبلغ</label>
                <Input
                  type="number"
                  value={newExpense.amount}
                  onChange={(e) => setNewExpense({ ...newExpense, amount: e.target.value })}
                  placeholder="0.00"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">طريقة الدفع</label>
                <Select 
                  value={newExpense.payment_method} 
                  onValueChange={(value) => setNewExpense({ ...newExpense, payment_method: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="اختر طريقة الدفع" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cash">نقدي</SelectItem>
                    <SelectItem value="bank">بنكي</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {newExpense.payment_method === 'cash' && (
                <div>
                  <label className="block text-sm font-medium mb-2">الخزينة</label>
                  <Select 
                    value={newExpense.cash_account_id} 
                    onValueChange={(value) => setNewExpense({ ...newExpense, cash_account_id: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="اختر الخزينة" />
                    </SelectTrigger>
                    <SelectContent>
                      {cashAccounts.map(ca => (
                        <SelectItem key={ca.id} value={ca.id.toString()}>
                          {ca.code} - {ca.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              {newExpense.payment_method === 'bank' && (
                <div>
                  <label className="block text-sm font-medium mb-2">البنك</label>
                  <Select 
                    value={newExpense.bank_account_id} 
                    onValueChange={(value) => setNewExpense({ ...newExpense, bank_account_id: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="اختر البنك" />
                    </SelectTrigger>
                    <SelectContent>
                      {bankAccounts.map(ba => (
                        <SelectItem key={ba.id} value={ba.id.toString()}>
                          {ba.code} - {ba.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium mb-2">الوصف</label>
                <Input
                  value={newExpense.description}
                  onChange={(e) => setNewExpense({ ...newExpense, description: e.target.value })}
                  placeholder="وصف المصروف"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">المرجع</label>
                <Input
                  value={newExpense.reference}
                  onChange={(e) => setNewExpense({ ...newExpense, reference: e.target.value })}
                  placeholder="مرجع اختياري"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">ملاحظات</label>
                <Input
                  value={newExpense.notes}
                  onChange={(e) => setNewExpense({ ...newExpense, notes: e.target.value })}
                  placeholder="ملاحظات اختيارية"
                />
              </div>
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setShowAddModal(false)}>
                  إلغاء
                </Button>
                <Button onClick={handleSubmit}>
                  إضافة
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}