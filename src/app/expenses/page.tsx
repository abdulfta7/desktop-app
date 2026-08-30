'use client';

import { useState, useEffect } from 'react';
import { Layout } from '@/components/layout/layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DollarSign, Plus, Check, Trash2, Search, Filter, ArrowUpRight, ArrowDownRight, CreditCard, Wallet, FileText } from 'lucide-react';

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
  const [stats, setStats] = useState({ total: 0, pending: 0, approved: 0 });
  
  // فلاتر
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');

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
    calculateStats();
  }, [expenses, searchTerm, filterStatus]);

  const fetchExpenses = async () => {
    try {
      const response = await fetch('/api/expenses');
      const result = await response.json();
      if (result.success) {
        setExpenses(result.data);
      } else {
        console.error('Error fetching expenses:', result.error);
        setExpenses([]);
      }
    } catch (error) {
      console.error('Error fetching expenses:', error);
      setExpenses([]);
    }
  };

  const fetchExpenseTypes = async () => {
    try {
      const response = await fetch('/api/expense-types');
      const result = await response.json();
      if (result.success) {
        setExpenseTypes(result.data);
      } else {
        console.error('Error fetching expense types:', result.error);
        setExpenseTypes([]);
      }
    } catch (error) {
      console.error('Error fetching expense types:', error);
      setExpenseTypes([]);
    }
  };

  const fetchCashAccounts = async () => {
    try {
      const response = await fetch('/api/cash-accounts');
      const result = await response.json();
      if (result.success) {
        setCashAccounts(result.data);
      } else {
        console.error('Error fetching cash accounts:', result.error);
        setCashAccounts([]);
      }
    } catch (error) {
      console.error('Error fetching cash accounts:', error);
      setCashAccounts([]);
    }
  };

  const fetchBankAccounts = async () => {
    try {
      const response = await fetch('/api/bank-accounts');
      const result = await response.json();
      if (result.success) {
        setBankAccounts(result.data);
      } else {
        console.error('Error fetching bank accounts:', result.error);
        setBankAccounts([]);
      }
    } catch (error) {
      console.error('Error fetching bank accounts:', error);
      setBankAccounts([]);
    }
  };

  const calculateStats = () => {
    let total = 0;
    let pending = 0;
    let approved = 0;

    expenses.forEach(exp => {
      total += exp.amount;
      if (exp.status === 'pending') pending += exp.amount;
      if (exp.status === 'approved') approved += exp.amount;
    });

    setStats({ total, pending, approved });
  };

  const filterExpenses = () => {
    return expenses.filter(exp => {
      const matchesSearch = !searchTerm || 
        exp.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        exp.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        exp.expense_type_name.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesStatus = !filterStatus || filterStatus === 'all' || exp.status === filterStatus;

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

      const result = await response.json();

      if (result.success) {
        setShowAddModal(false);
        fetchExpenses();
        alert('تم حفظ المصروف بنجاح');
      } else {
        alert(result.error || 'حدث خطأ في الحفظ');
      }
    } catch (error) {
      console.error('Error creating expense:', error);
      alert('حدث خطأ في الاتصال');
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
      'pending': 'bg-amber-100 text-amber-800 border border-amber-200',
      'approved': 'bg-emerald-100 text-emerald-800 border border-emerald-200',
      'rejected': 'bg-rose-100 text-rose-800 border border-rose-200'
    };
    return colors[status] || 'bg-gray-100 text-gray-800 border border-gray-200';
  };

  const getStatusLabel = (status: string) => {
    const labels: { [key: string]: string } = {
      'pending': 'معلق',
      'approved': 'معتمد',
      'rejected': 'مرفوض'
    };
    return labels[status] || status;
  };

  const formatCurrency = (num: number) => {
    return new Intl.NumberFormat('ar-EG', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(num) + ' ج.م';
  };

  const filteredExpenses = filterExpenses();

  return (
    <Layout>
      <div className="space-y-6 animate-fade-in p-2">
        {/* Header Section */}
        <div className="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3 text-gray-800">
              <div className="bg-rose-100 p-2 rounded-xl">
                <DollarSign className="w-8 h-8 text-rose-600" />
              </div>
              <span className="text-gradient">المصروفات</span>
            </h1>
            <p className="text-gray-500 mt-1 mr-14">إدارة وتتبع المصروفات اليومية والتشغيلية</p>
          </div>
          <Button onClick={handleAddExpense} className="flex items-center gap-2 bg-gradient-to-r from-rose-500 to-rose-600 hover:from-rose-600 hover:to-rose-700 shadow-md hover:shadow-lg transition-all rounded-xl px-6 py-5 h-auto text-base">
            <Plus className="w-5 h-5" />
            إضافة مصروف جديد
          </Button>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="card-premium">
            <CardContent className="p-6">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm font-medium text-gray-500 mb-1">إجمالي المصروفات</p>
                  <h3 className="text-3xl font-bold text-gray-800">{formatCurrency(stats.total)}</h3>
                </div>
                <div className="bg-blue-50 p-3 rounded-xl shadow-sm">
                  <Wallet className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="card-premium">
            <CardContent className="p-6">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm font-medium text-gray-500 mb-1">مصروفات معتمدة</p>
                  <h3 className="text-3xl font-bold text-emerald-600">{formatCurrency(stats.approved)}</h3>
                </div>
                <div className="bg-emerald-50 p-3 rounded-xl shadow-sm">
                  <Check className="w-6 h-6 text-emerald-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="card-premium">
            <CardContent className="p-6">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm font-medium text-gray-500 mb-1">قيد الانتظار (معلق)</p>
                  <h3 className="text-3xl font-bold text-amber-600">{formatCurrency(stats.pending)}</h3>
                </div>
                <div className="bg-amber-50 p-3 rounded-xl shadow-sm">
                  <Filter className="w-6 h-6 text-amber-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters Section */}
        <Card className="card-premium border-0 bg-white/80 backdrop-blur-sm">
          <CardContent className="p-4">
            <div className="flex flex-col md:flex-row gap-4 items-end">
              <div className="flex-1 w-full">
                <label className="block text-sm font-medium text-gray-600 mb-2">البحث الذكي</label>
                <div className="relative group">
                  <Search className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 group-hover:text-primary-500 transition-colors" />
                  <Input
                    placeholder="ابحث بالكود، الوصف، أو نوع المصروف..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pr-12 h-12 bg-gray-50 border-gray-200 focus:bg-white rounded-xl transition-all shadow-sm"
                  />
                </div>
              </div>
              <div className="w-full md:w-64">
                <label className="block text-sm font-medium text-gray-600 mb-2">تصفية حسب الحالة</label>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="h-12 bg-gray-50 border-gray-200 rounded-xl shadow-sm">
                    <SelectValue placeholder="عرض كل الحالات" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl shadow-lg border-0">
                    <SelectItem value="all">عرض كل الحالات</SelectItem>
                    <SelectItem value="pending">معلق</SelectItem>
                    <SelectItem value="approved">معتمد</SelectItem>
                    <SelectItem value="rejected">مرفوض</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Expenses Table */}
        <Card className="card-premium overflow-hidden border-0">
          <CardHeader className="bg-gray-50/50 border-b border-gray-100 py-4">
            <CardTitle className="text-lg font-semibold text-gray-700 flex items-center gap-2">
              <FileText className="w-5 h-5 text-gray-400" />
              سجل المصروفات
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-right">
                <thead className="bg-gray-50/80 text-gray-600 font-medium">
                  <tr>
                    <th className="px-6 py-4 rounded-tr-lg">الكود / التاريخ</th>
                    <th className="px-6 py-4">تفاصيل المصروف</th>
                    <th className="px-6 py-4">طريقة الدفع</th>
                    <th className="px-6 py-4">المبلغ</th>
                    <th className="px-6 py-4">الحالة</th>
                    <th className="px-6 py-4 rounded-tl-lg text-center">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {filteredExpenses.length > 0 ? (
                    filteredExpenses.map((expense) => (
                      <tr key={expense.id} className="hover:bg-blue-50/30 transition-colors group">
                        <td className="px-6 py-4">
                          <div className="font-semibold text-gray-800">{expense.code}</div>
                          <div className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                            {new Date(expense.date).toLocaleDateString('ar-EG')}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-rose-50 flex items-center justify-center flex-shrink-0">
                              <DollarSign className="w-5 h-5 text-rose-500" />
                            </div>
                            <div>
                              <div className="font-semibold text-gray-800">{expense.expense_type_name}</div>
                              <div className="text-xs text-gray-500 mt-1 max-w-[200px] truncate" title={expense.description}>
                                {expense.description || 'بدون وصف'}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            {expense.payment_method === 'cash' ? (
                              <Wallet className="w-4 h-4 text-emerald-500" />
                            ) : (
                              <CreditCard className="w-4 h-4 text-blue-500" />
                            )}
                            <span className="font-medium text-gray-700">
                              {expense.payment_method === 'cash' ? 'نقدي' : 'بنكي'}
                            </span>
                          </div>
                          <div className="text-xs text-gray-500 mt-1">
                            {expense.payment_method === 'cash' ? expense.cash_account_name : expense.bank_account_name}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="font-bold text-gray-900 text-base">{formatCurrency(expense.amount)}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 w-fit ${getStatusColor(expense.status)}`}>
                            {expense.status === 'approved' && <Check className="w-3 h-3" />}
                            {getStatusLabel(expense.status)}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <div className="flex justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            {expense.status === 'pending' ? (
                              <>
                                <Button
                                  size="sm"
                                  className="bg-emerald-50 text-emerald-600 hover:bg-emerald-100 hover:text-emerald-700 border border-emerald-200 shadow-sm"
                                  onClick={() => handleApproveExpense(expense.id)}
                                  title="اعتماد"
                                >
                                  <Check className="w-4 h-4 ml-1" /> اعتماد
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="text-rose-500 hover:bg-rose-50 hover:text-rose-700"
                                  onClick={() => handleDeleteExpense(expense.id)}
                                  title="حذف"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </>
                            ) : (
                              <span className="text-xs text-gray-400 italic">لا توجد إجراءات</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                        <div className="flex flex-col items-center justify-center gap-3">
                          <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center">
                            <FileText className="w-8 h-8 text-gray-300" />
                          </div>
                          <p className="font-medium text-lg">لا توجد مصروفات مطابقة للبحث</p>
                          <Button variant="outline" onClick={handleAddExpense} className="mt-2 rounded-xl">
                            إضافة مصروف جديد
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* نافذة إضافة مصروف */}
        {showAddModal && (
          <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in p-4">
            <Card className="w-full max-w-2xl shadow-2xl border-0 overflow-hidden rounded-2xl animate-slide-in">
              <CardHeader className="bg-gradient-to-r from-rose-500 to-rose-600 text-white p-6">
                <CardTitle className="text-xl flex items-center gap-2">
                  <Plus className="w-5 h-5" />
                  إضافة مصروف جديد
                </CardTitle>
                <p className="text-rose-100 text-sm mt-1">أدخل بيانات المصروف الجديد ليتم تسجيله في النظام</p>
              </CardHeader>
              <CardContent className="p-6 bg-gray-50">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700">رقم السند / الكود</label>
                    <Input
                      value={newExpense.code}
                      onChange={(e) => setNewExpense({ ...newExpense, code: e.target.value })}
                      className="bg-white rounded-xl h-11 border-gray-200"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700">التاريخ</label>
                    <Input
                      type="date"
                      value={newExpense.date}
                      onChange={(e) => setNewExpense({ ...newExpense, date: e.target.value })}
                      className="bg-white rounded-xl h-11 border-gray-200"
                    />
                  </div>
                  
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-sm font-semibold text-gray-700">نوع المصروف <span className="text-rose-500">*</span></label>
                    <Select 
                      value={newExpense.expense_type_id} 
                      onValueChange={(value) => setNewExpense({ ...newExpense, expense_type_id: value })}
                    >
                      <SelectTrigger className="bg-white rounded-xl h-11 border-gray-200">
                        <SelectValue placeholder="اختر تصنيف المصروف" />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl shadow-lg border-0">
                        {expenseTypes.map(et => (
                          <SelectItem key={et.id} value={et.id.toString()}>
                            <div className="flex items-center gap-2">
                              <span className="font-medium">{et.name}</span>
                              <span className="text-xs text-gray-400">({et.code})</span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700">المبلغ <span className="text-rose-500">*</span></label>
                    <div className="relative">
                      <Input
                        type="number"
                        value={newExpense.amount}
                        onChange={(e) => setNewExpense({ ...newExpense, amount: e.target.value })}
                        placeholder="0.00"
                        className="bg-white rounded-xl h-11 border-gray-200 pl-12 font-semibold text-lg text-rose-600"
                      />
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-medium text-sm">
                        ج.م
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700">طريقة الدفع</label>
                    <Select 
                      value={newExpense.payment_method} 
                      onValueChange={(value) => setNewExpense({ ...newExpense, payment_method: value, cash_account_id: '', bank_account_id: '' })}
                    >
                      <SelectTrigger className="bg-white rounded-xl h-11 border-gray-200">
                        <SelectValue placeholder="اختر طريقة الدفع" />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl shadow-lg border-0">
                        <SelectItem value="cash">
                          <div className="flex items-center gap-2"><Wallet className="w-4 h-4 text-emerald-500" /> نقدي</div>
                        </SelectItem>
                        <SelectItem value="bank">
                          <div className="flex items-center gap-2"><CreditCard className="w-4 h-4 text-blue-500" /> تحويل بنكي / شيك</div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {newExpense.payment_method === 'cash' && (
                    <div className="space-y-2 md:col-span-2 animate-fade-in">
                      <label className="text-sm font-semibold text-gray-700">الخزينة</label>
                      <Select 
                        value={newExpense.cash_account_id} 
                        onValueChange={(value) => setNewExpense({ ...newExpense, cash_account_id: value })}
                      >
                        <SelectTrigger className="bg-white rounded-xl h-11 border-gray-200">
                          <SelectValue placeholder="اختر الخزينة ليتم الخصم منها" />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl shadow-lg border-0">
                          {cashAccounts.map(ca => (
                            <SelectItem key={ca.id} value={ca.id.toString()}>
                              {ca.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {newExpense.payment_method === 'bank' && (
                    <div className="space-y-2 md:col-span-2 animate-fade-in">
                      <label className="text-sm font-semibold text-gray-700">الحساب البنكي</label>
                      <Select 
                        value={newExpense.bank_account_id} 
                        onValueChange={(value) => setNewExpense({ ...newExpense, bank_account_id: value })}
                      >
                        <SelectTrigger className="bg-white rounded-xl h-11 border-gray-200">
                          <SelectValue placeholder="اختر الحساب البنكي ليتم الخصم منه" />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl shadow-lg border-0">
                          {bankAccounts.map(ba => (
                            <SelectItem key={ba.id} value={ba.id.toString()}>
                              {ba.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <div className="space-y-2 md:col-span-2">
                    <label className="text-sm font-semibold text-gray-700">البيان / الوصف</label>
                    <Input
                      value={newExpense.description}
                      onChange={(e) => setNewExpense({ ...newExpense, description: e.target.value })}
                      placeholder="اكتب وصفاً تفصيلياً للمصروف..."
                      className="bg-white rounded-xl h-11 border-gray-200"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700">مرجع / فاتورة (اختياري)</label>
                    <Input
                      value={newExpense.reference}
                      onChange={(e) => setNewExpense({ ...newExpense, reference: e.target.value })}
                      placeholder="رقم الفاتورة أو الإيصال"
                      className="bg-white rounded-xl h-11 border-gray-200"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700">ملاحظات (اختياري)</label>
                    <Input
                      value={newExpense.notes}
                      onChange={(e) => setNewExpense({ ...newExpense, notes: e.target.value })}
                      placeholder="أية ملاحظات إضافية"
                      className="bg-white rounded-xl h-11 border-gray-200"
                    />
                  </div>
                </div>

                <div className="flex gap-3 justify-end mt-8 pt-6 border-t border-gray-200">
                  <Button variant="outline" onClick={() => setShowAddModal(false)} className="rounded-xl px-6 h-11 font-medium text-gray-600 bg-white">
                    إلغاء
                  </Button>
                  <Button 
                    onClick={handleSubmit} 
                    className="rounded-xl px-8 h-11 font-medium bg-rose-600 hover:bg-rose-700 text-white shadow-md shadow-rose-200"
                    disabled={!newExpense.expense_type_id || !newExpense.amount}
                  >
                    حفظ المصروف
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