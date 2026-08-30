'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Layout } from '@/components/layout/layout';
import { Receipt, Plus, Check, Trash2, Search, Filter } from 'lucide-react';

interface PaymentVoucher {
  id: number;
  voucher_number: string;
  voucher_date: string;
  supplier_id: number;
  supplier_name: string;
  supplier_code: string;
  cash_account_id?: number;
  cash_account_name?: string;
  bank_account_id?: number;
  bank_account_name?: string;
  amount: number;
  payment_method: string;
  notes?: string;
  status: string;
  created_at: string;
}

interface Supplier {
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
  account_number: string;
}

export default function PaymentVouchersPage() {
  const [vouchers, setVouchers] = useState<PaymentVoucher[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [cashAccounts, setCashAccounts] = useState<CashAccount[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  
  // فلاتر
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('');

  // نموذج إضافة سند
  const [newVoucher, setNewVoucher] = useState({
    voucher_date: new Date().toISOString().split('T')[0],
    supplier_id: '',
    cash_account_id: '',
    bank_account_id: '',
    amount: '',
    payment_method: 'cash',
    notes: ''
  });

  useEffect(() => {
    fetchVouchers();
    fetchSuppliers();
    fetchCashAccounts();
    fetchBankAccounts();
  }, []);

  useEffect(() => {
    filterVouchers();
  }, [vouchers, searchTerm, filterStatus]);

  const fetchVouchers = async () => {
    try {
      const response = await fetch('/api/payment-vouchers');
      const data = await response.json();
      if (data.success) setVouchers(data.data);
    } catch (error) {
      console.error('Error fetching payment vouchers:', error);
    }
  };

  const fetchSuppliers = async () => {
    try {
      const response = await fetch('/api/suppliers');
      const data = await response.json();
      if (data.success) setSuppliers(data.data);
    } catch (error) {
      console.error('Error fetching suppliers:', error);
    }
  };

  const fetchCashAccounts = async () => {
    try {
      const response = await fetch('/api/cash-accounts');
      const data = await response.json();
      if (data.success) setCashAccounts(data.data);
    } catch (error) {
      console.error('Error fetching cash accounts:', error);
    }
  };

  const fetchBankAccounts = async () => {
    try {
      const response = await fetch('/api/bank-accounts');
      const data = await response.json();
      if (data.success) setBankAccounts(data.data);
    } catch (error) {
      console.error('Error fetching bank accounts:', error);
    }
  };

  const filterVouchers = () => {
    if (!searchTerm && !filterStatus) {
      return vouchers;
    }

    return vouchers.filter(voucher => {
      const matchesSearch = !searchTerm || 
        voucher.voucher_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
        voucher.supplier_name.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesStatus = !filterStatus || voucher.status === filterStatus;

      return matchesSearch && matchesStatus;
    });
  };

  const handleAddVoucher = () => {
    setNewVoucher({
      voucher_date: new Date().toISOString().split('T')[0],
      supplier_id: '',
      cash_account_id: '',
      bank_account_id: '',
      amount: '',
      payment_method: 'cash',
      notes: ''
    });
    setShowAddModal(true);
  };

  const handleSubmit = async () => {
    try {
      const response = await fetch('/api/payment-vouchers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newVoucher,
          supplier_id: parseInt(newVoucher.supplier_id),
          cash_account_id: newVoucher.cash_account_id ? parseInt(newVoucher.cash_account_id) : null,
          bank_account_id: newVoucher.bank_account_id ? parseInt(newVoucher.bank_account_id) : null,
          amount: parseFloat(newVoucher.amount)
        })
      });

      if (response.ok) {
        setShowAddModal(false);
        fetchVouchers();
      }
    } catch (error) {
      console.error('Error creating payment voucher:', error);
    }
  };

  const handlePostVoucher = async (voucherId: number) => {
    if (!confirm('هل أنت متأكد من ترحيل هذا السند؟')) return;

    try {
      const response = await fetch(`/api/payment-vouchers/${voucherId}`, {
        method: 'POST'
      });

      if (response.ok) {
        fetchVouchers();
      }
    } catch (error) {
      console.error('Error posting payment voucher:', error);
    }
  };

  const handleDeleteVoucher = async (voucherId: number) => {
    if (!confirm('هل أنت متأكد من حذف هذا السند؟')) return;

    try {
      const response = await fetch(`/api/payment-vouchers/${voucherId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        fetchVouchers();
      }
    } catch (error) {
      console.error('Error deleting payment voucher:', error);
    }
  };

  const getStatusColor = (status: string) => {
    const colors: { [key: string]: string } = {
      'draft': 'bg-yellow-100 text-yellow-800 border-yellow-200',
      'posted': 'bg-rose-100 text-rose-800 border-rose-200',
      'cancelled': 'bg-gray-100 text-gray-800 border-gray-200'
    };
    return colors[status] || 'bg-gray-100 text-gray-800 border-gray-200';
  };

  const getStatusLabel = (status: string) => {
    const labels: { [key: string]: string } = {
      'draft': 'مسودة',
      'posted': 'مرحل',
      'cancelled': 'ملغي'
    };
    return labels[status] || status;
  };

  const filteredVouchers = filterVouchers();

  return (
    <Layout>
      <div className="space-y-6 animate-fade-in p-2">
        {/* Header Section */}
        <div className="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3 text-gray-800">
              <div className="bg-rose-100 p-2 rounded-xl">
                <Receipt className="w-8 h-8 text-rose-600" />
              </div>
              <span className="text-gradient">سندات الصرف</span>
            </h1>
            <p className="text-gray-500 mt-1 mr-14">إدارة سندات صرف النقدية للموردين والجهات الأخرى</p>
          </div>
          <Button onClick={handleAddVoucher} className="flex items-center gap-2 bg-gradient-to-r from-rose-500 to-rose-600 hover:from-rose-600 hover:to-rose-700 shadow-md hover:shadow-lg transition-all rounded-xl px-6 py-5 h-auto text-base">
            <Plus className="h-5 w-5 ml-2" />
            سند جديد
          </Button>
        </div>

        {/* فلاتر البحث */}
        <Card className="card-premium border-0 bg-white/80 backdrop-blur-sm">
          <CardHeader className="bg-gray-50/50 border-b border-gray-100 py-4">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-lg font-semibold text-gray-700">
                <Filter className="h-5 w-5 text-gray-400" />
                سجل السندات
              </CardTitle>
              <div className="flex items-center gap-3">
                <div className="relative group">
                  <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400 group-hover:text-rose-500 transition-colors" />
                  <Input
                    placeholder="بحث برقم السند أو المورد..."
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
                    <SelectItem value="draft">مسودة</SelectItem>
                    <SelectItem value="posted">مرحل</SelectItem>
                    <SelectItem value="cancelled">ملغي</SelectItem>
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
                    <th className="px-6 py-4 rounded-tr-lg">رقم السند</th>
                    <th className="px-6 py-4">التاريخ</th>
                    <th className="px-6 py-4">المورد</th>
                    <th className="px-6 py-4">طريقة الدفع</th>
                    <th className="px-6 py-4">المبلغ</th>
                    <th className="px-6 py-4">الحالة</th>
                    <th className="px-6 py-4 rounded-tl-lg text-center">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {filteredVouchers.map((voucher) => (
                    <tr key={voucher.id} className="hover:bg-rose-50/30 transition-colors group">
                      <td className="px-6 py-4 font-semibold text-gray-800">{voucher.voucher_number}</td>
                      <td className="px-6 py-4 text-gray-500">
                        {new Date(voucher.voucher_date).toLocaleDateString('ar-EG')}
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-medium text-gray-900">{voucher.supplier_name}</div>
                        <div className="text-xs text-gray-500">{voucher.supplier_code}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-medium">{voucher.payment_method === 'cash' ? 'نقدي' : 'بنكي'}</span>
                        {voucher.cash_account_name && (
                          <div className="text-xs text-gray-500 mt-1">{voucher.cash_account_name}</div>
                        )}
                        {voucher.bank_account_name && (
                          <div className="text-xs text-gray-500 mt-1">{voucher.bank_account_name}</div>
                        )}
                      </td>
                      <td className="px-6 py-4 font-bold text-gray-900 text-lg">
                        {voucher.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-sm font-normal text-gray-500">ج.م</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 w-fit border ${getStatusColor(voucher.status)}`}>
                          {voucher.status === 'posted' && <Check className="w-3 h-3" />}
                          {getStatusLabel(voucher.status)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <div className="flex justify-center gap-2">
                          {voucher.status === 'draft' && (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handlePostVoucher(voucher.id)}
                                title="ترحيل"
                                className="hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200"
                              >
                                <Check className="w-4 h-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => handleDeleteVoucher(voucher.id)}
                                title="حذف"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredVouchers.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-6 py-8 text-center text-gray-500">
                        لا توجد سندات صرف مطابقة للبحث
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* نافذة إضافة سند */}
        {showAddModal && (
          <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in p-4">
            <Card className="w-full max-w-xl shadow-2xl border-0 overflow-hidden rounded-2xl animate-slide-in">
              <CardHeader className="bg-gradient-to-r from-rose-500 to-rose-600 text-white p-6">
                <CardTitle className="text-xl flex items-center gap-2">
                  <Plus className="w-5 h-5" />
                  إضافة سند صرف جديد
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6 bg-gray-50">
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-2 text-gray-700">التاريخ</label>
                      <Input
                        type="date"
                        value={newVoucher.voucher_date}
                        onChange={(e) => setNewVoucher({ ...newVoucher, voucher_date: e.target.value })}
                        className="bg-white rounded-xl h-11 border-gray-200"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2 text-gray-700">المبلغ</label>
                      <Input
                        type="number"
                        value={newVoucher.amount}
                        onChange={(e) => setNewVoucher({ ...newVoucher, amount: e.target.value })}
                        placeholder="0.00"
                        className="bg-white rounded-xl h-11 border-gray-200 text-lg font-semibold text-rose-600"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2 text-gray-700">المورد</label>
                    <Select 
                      value={newVoucher.supplier_id} 
                      onValueChange={(value) => setNewVoucher({ ...newVoucher, supplier_id: value })}
                    >
                      <SelectTrigger className="bg-white rounded-xl h-11 border-gray-200">
                        <SelectValue placeholder="اختر المورد" />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl shadow-lg border-0">
                        {suppliers.map(s => (
                          <SelectItem key={s.id} value={s.id.toString()}>
                            {s.code} - {s.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2 text-gray-700">طريقة الدفع</label>
                    <Select 
                      value={newVoucher.payment_method} 
                      onValueChange={(value) => setNewVoucher({ ...newVoucher, payment_method: value })}
                    >
                      <SelectTrigger className="bg-white rounded-xl h-11 border-gray-200">
                        <SelectValue placeholder="اختر طريقة الدفع" />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl shadow-lg border-0">
                        <SelectItem value="cash">نقدي</SelectItem>
                        <SelectItem value="bank">بنكي</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {newVoucher.payment_method === 'cash' && (
                    <div className="animate-fade-in">
                      <label className="block text-sm font-medium mb-2 text-gray-700">الخزينة</label>
                      <Select 
                        value={newVoucher.cash_account_id} 
                        onValueChange={(value) => setNewVoucher({ ...newVoucher, cash_account_id: value })}
                      >
                        <SelectTrigger className="bg-white rounded-xl h-11 border-gray-200">
                          <SelectValue placeholder="اختر الخزينة" />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl shadow-lg border-0">
                          {cashAccounts.map(ca => (
                            <SelectItem key={ca.id} value={ca.id.toString()}>
                              {ca.code} - {ca.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  {newVoucher.payment_method === 'bank' && (
                    <div className="animate-fade-in">
                      <label className="block text-sm font-medium mb-2 text-gray-700">البنك</label>
                      <Select 
                        value={newVoucher.bank_account_id} 
                        onValueChange={(value) => setNewVoucher({ ...newVoucher, bank_account_id: value })}
                      >
                        <SelectTrigger className="bg-white rounded-xl h-11 border-gray-200">
                          <SelectValue placeholder="اختر البنك" />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl shadow-lg border-0">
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
                    <label className="block text-sm font-medium mb-2 text-gray-700">ملاحظات</label>
                    <Input
                      value={newVoucher.notes}
                      onChange={(e) => setNewVoucher({ ...newVoucher, notes: e.target.value })}
                      placeholder="ملاحظات السند (اختياري)"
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
                    disabled={!newVoucher.supplier_id || !newVoucher.amount || (newVoucher.payment_method === 'cash' && !newVoucher.cash_account_id) || (newVoucher.payment_method === 'bank' && !newVoucher.bank_account_id)}
                    className="rounded-xl px-8 h-11 font-medium bg-rose-600 hover:bg-rose-700 text-white shadow-md shadow-rose-200"
                  >
                    حفظ السند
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