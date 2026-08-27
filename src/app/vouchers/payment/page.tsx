'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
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
      setVouchers(data);
    } catch (error) {
      console.error('Error fetching payment vouchers:', error);
    }
  };

  const fetchSuppliers = async () => {
    try {
      const response = await fetch('/api/suppliers');
      const data = await response.json();
      setSuppliers(data);
    } catch (error) {
      console.error('Error fetching suppliers:', error);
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
      'draft': 'bg-yellow-100 text-yellow-800',
      'posted': 'bg-green-100 text-green-800',
      'cancelled': 'bg-red-100 text-red-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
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
    <div className="container mx-auto p-6" dir="rtl">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Receipt className="w-8 h-8" />
          سندات الصرف
        </h1>
        <Button onClick={handleAddVoucher} className="flex items-center gap-2">
          <Plus className="w-4 h-4" />
          سند جديد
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
                  placeholder="ابحث برقم السند أو المورد..."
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
                  <SelectItem value="draft">مسودة</SelectItem>
                  <SelectItem value="posted">مرحل</SelectItem>
                  <SelectItem value="cancelled">ملغي</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* جدول سندات الصرف */}
      <Card>
        <CardHeader>
          <CardTitle>قائمة سندات الصرف</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-right p-3 font-medium">رقم السند</th>
                  <th className="text-right p-3 font-medium">التاريخ</th>
                  <th className="text-right p-3 font-medium">المورد</th>
                  <th className="text-right p-3 font-medium">طريقة الدفع</th>
                  <th className="text-right p-3 font-medium">المبلغ</th>
                  <th className="text-right p-3 font-medium">الحالة</th>
                  <th className="text-right p-3 font-medium">إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {filteredVouchers.map((voucher) => (
                  <tr key={voucher.id} className="border-b hover:bg-gray-50">
                    <td className="p-3 font-medium">{voucher.voucher_number}</td>
                    <td className="p-3">
                      {new Date(voucher.voucher_date).toLocaleDateString('ar-EG')}
                    </td>
                    <td className="p-3">
                      <div className="font-medium">{voucher.supplier_name}</div>
                      <div className="text-sm text-gray-500">{voucher.supplier_code}</div>
                    </td>
                    <td className="p-3">
                      {voucher.payment_method === 'cash' ? 'نقدي' : 'بنكي'}
                      {voucher.cash_account_name && (
                        <div className="text-sm text-gray-500">{voucher.cash_account_name}</div>
                      )}
                      {voucher.bank_account_name && (
                        <div className="text-sm text-gray-500">{voucher.bank_account_name}</div>
                      )}
                    </td>
                    <td className="p-3 font-medium">{voucher.amount.toFixed(2)}</td>
                    <td className="p-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(voucher.status)}`}>
                        {getStatusLabel(voucher.status)}
                      </span>
                    </td>
                    <td className="p-3">
                      <div className="flex gap-2">
                        {voucher.status === 'draft' && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handlePostVoucher(voucher.id)}
                            title="ترحيل"
                          >
                            <Check className="w-4 h-4 text-green-600" />
                          </Button>
                        )}
                        {voucher.status === 'draft' && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDeleteVoucher(voucher.id)}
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

      {/* نافذة إضافة سند */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle>إضافة سند صرف جديد</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">التاريخ</label>
                <Input
                  type="date"
                  value={newVoucher.voucher_date}
                  onChange={(e) => setNewVoucher({ ...newVoucher, voucher_date: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">المورد</label>
                <Select 
                  value={newVoucher.supplier_id} 
                  onValueChange={(value) => setNewVoucher({ ...newVoucher, supplier_id: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="اختر المورد" />
                  </SelectTrigger>
                  <SelectContent>
                    {suppliers.map(s => (
                      <SelectItem key={s.id} value={s.id.toString()}>
                        {s.code} - {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">طريقة الدفع</label>
                <Select 
                  value={newVoucher.payment_method} 
                  onValueChange={(value) => setNewVoucher({ ...newVoucher, payment_method: value })}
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
              {newVoucher.payment_method === 'cash' && (
                <div>
                  <label className="block text-sm font-medium mb-2">الخزينة</label>
                  <Select 
                    value={newVoucher.cash_account_id} 
                    onValueChange={(value) => setNewVoucher({ ...newVoucher, cash_account_id: value })}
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
              {newVoucher.payment_method === 'bank' && (
                <div>
                  <label className="block text-sm font-medium mb-2">البنك</label>
                  <Select 
                    value={newVoucher.bank_account_id} 
                    onValueChange={(value) => setNewVoucher({ ...newVoucher, bank_account_id: value })}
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
                <label className="block text-sm font-medium mb-2">المبلغ</label>
                <Input
                  type="number"
                  value={newVoucher.amount}
                  onChange={(e) => setNewVoucher({ ...newVoucher, amount: e.target.value })}
                  placeholder="0.00"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">ملاحظات</label>
                <Input
                  value={newVoucher.notes}
                  onChange={(e) => setNewVoucher({ ...newVoucher, notes: e.target.value })}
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