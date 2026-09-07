'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Layout } from '@/components/layout/layout';
import { ArrowLeftRight, Plus, Eye, Check, Trash2, Search, Filter, Printer, Download } from 'lucide-react';
import { safeFetchArray, safeFetch, ensureArray, safeFilter } from '@/lib/utils/data-helpers';

interface PurchaseReturn {
  id: number;
  return_number: string;
  return_date: string;
  supplier_id: number;
  supplier_name: string;
  supplier_code: string;
  warehouse_id: number;
  warehouse_name: string;
  purchase_invoice_id?: number;
  purchase_invoice_number?: string;
  subtotal: number;
  tax: number;
  total: number;
  notes?: string;
  status: string;
  created_at: string;
}

interface Supplier {
  id: number;
  code: string;
  name: string;
}

interface Warehouse {
  id: number;
  code: string;
  name: string;
}

interface Product {
  id: number;
  code: string;
  name: string;
  purchase_price: number;
}

export default function PurchaseReturnsPage() {
  const [purchaseReturns, setPurchaseReturns] = useState<PurchaseReturn[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedReturn, setSelectedReturn] = useState<PurchaseReturn | null>(null);
  
  // فلاتر
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('');

  // نموذج إضافة مرتجع
  const [newReturn, setNewReturn] = useState({
    return_date: new Date().toISOString().split('T')[0],
    supplier_id: '',
    warehouse_id: '',
    purchase_invoice_id: '',
    notes: '',
    details: [] as Array<{ product_id: string; quantity: string; unit_price: string; discount: string; tax_rate: string }>
  });

  useEffect(() => {
    fetchPurchaseReturns();
    fetchSuppliers();
    fetchWarehouses();
    fetchProducts();
  }, []);

  useEffect(() => {
    filterReturns();
  }, [purchaseReturns, searchTerm, filterStatus]);

  const fetchPurchaseReturns = async () => {
    const data = await safeFetchArray<PurchaseReturn>('/api/purchase-returns');
    setPurchaseReturns(data);
  };

  const fetchSuppliers = async () => {
    const data = await safeFetchArray<Supplier>('/api/suppliers');
    setSuppliers(data);
  };

  const fetchWarehouses = async () => {
    const data = await safeFetchArray<Warehouse>('/api/warehouses');
    setWarehouses(data.success ? data.data : (Array.isArray(data) ? data : []));
  };

  const fetchProducts = async () => {
    const data = await safeFetchArray<Product>('/api/products');
    setProducts(data);
  };

  const filterReturns = () => {
    return safeFilter(purchaseReturns, ret => {
      const matchesSearch = !searchTerm || 
        ret.return_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
        ret.supplier_name.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesStatus = !filterStatus || ret.status === filterStatus;

      return matchesSearch && matchesStatus;
    });
  };

  const handleAddReturn = () => {
    setNewReturn({
      return_date: new Date().toISOString().split('T')[0],
      supplier_id: '',
      warehouse_id: '',
      purchase_invoice_id: '',
      notes: '',
      details: []
    });
    setShowAddModal(true);
  };

  const handleAddDetail = () => {
    setNewReturn({
      ...newReturn,
      details: [...newReturn.details, { product_id: '', quantity: '', unit_price: '', discount: '0', tax_rate: '0' }]
    });
  };

  const handleDetailChange = (index: number, field: string, value: string) => {
    const newDetails = [...newReturn.details];
    newDetails[index] = { ...newDetails[index], [field]: value };
    setNewReturn({ ...newReturn, details: newDetails });
  };

  const handleRemoveDetail = (index: number) => {
    const newDetails = newReturn.details.filter((_, i) => i !== index);
    setNewReturn({ ...newReturn, details: newDetails });
  };

  const handleSubmit = async () => {
    try {
      const response = await fetch('/api/purchase-returns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newReturn,
          supplier_id: parseInt(newReturn.supplier_id),
          warehouse_id: parseInt(newReturn.warehouse_id),
          purchase_invoice_id: newReturn.purchase_invoice_id ? parseInt(newReturn.purchase_invoice_id) : null,
          details: newReturn.details.map(d => ({
            product_id: parseInt(d.product_id),
            quantity: parseFloat(d.quantity),
            unit_price: parseFloat(d.unit_price),
            discount: parseFloat(d.discount),
            tax_rate: parseFloat(d.tax_rate)
          }))
        })
      });

      if (response.ok) {
        setShowAddModal(false);
        fetchPurchaseReturns();
      }
    } catch (error) {
      console.error('Error creating purchase return:', error);
    }
  };

  const handlePostReturn = async (returnId: number) => {
    if (!confirm('هل أنت متأكد من ترحيل هذا المرتجع؟')) return;

    try {
      const response = await fetch(`/api/purchase-returns/${returnId}`, {
        method: 'POST'
      });

      if (response.ok) {
        fetchPurchaseReturns();
      }
    } catch (error) {
      console.error('Error posting purchase return:', error);
    }
  };

  const handleDeleteReturn = async (returnId: number) => {
    if (!confirm('هل أنت متأكد من حذف هذا المرتجع؟')) return;

    try {
      const response = await fetch(`/api/purchase-returns/${returnId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        fetchPurchaseReturns();
      }
    } catch (error) {
      console.error('Error deleting purchase return:', error);
    }
  };

  const getStatusLabel = (status: string) => {
    const labels: { [key: string]: string } = {
      'draft': 'مسودة',
      'posted': 'مرحل',
      'cancelled': 'ملغي'
    };
    return labels[status] || status;
  };

  const filteredReturns = filterReturns();

  return (
    <Layout>
      <div className="space-y-6 animate-fade-in p-2">
        {/* Header Section */}
        <div className="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3 text-gray-800">
              <div className="bg-blue-100 p-2 rounded-xl">
                <ArrowLeftRight className="w-8 h-8 text-blue-600" />
              </div>
              <span className="text-gradient">مرتجعات الشراء</span>
            </h1>
            <p className="text-gray-500 mt-1 mr-14">إدارة مرتجعات المشتريات واسترجاع البضائع للموردين</p>
          </div>
          <Button onClick={handleAddReturn} className="flex items-center gap-2 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 shadow-md hover:shadow-lg transition-all rounded-xl px-6 py-5 h-auto text-base">
            <Plus className="h-5 w-5 ml-2" />
            مرتجع جديد
          </Button>
        </div>

        <Card className="card-premium border-0 bg-white/80 backdrop-blur-sm">
          <CardHeader className="bg-gray-50/50 border-b border-gray-100 py-4">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-lg font-semibold text-gray-700">
                <Filter className="h-5 w-5 text-gray-400" />
                سجل المرتجعات
              </CardTitle>
              <div className="flex items-center gap-3">
                <div className="relative group">
                  <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400 group-hover:text-blue-500 transition-colors" />
                  <Input
                    placeholder="بحث برقم المرتجع أو المورد..."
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
                    <th className="px-6 py-4 rounded-tr-lg">رقم المرتجع</th>
                    <th className="px-6 py-4">التاريخ</th>
                    <th className="px-6 py-4">المورد</th>
                    <th className="px-6 py-4">المخزن</th>
                    <th className="px-6 py-4">الإجمالي</th>
                    <th className="px-6 py-4">الحالة</th>
                    <th className="px-6 py-4 rounded-tl-lg text-center">الإجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {filteredReturns && filteredReturns.map((ret) => (
                    <tr key={ret.id} className="hover:bg-blue-50/30 transition-colors group">
                      <td className="px-6 py-4 font-semibold text-gray-800">{ret.return_number}</td>
                      <td className="px-6 py-4 text-gray-500">{new Date(ret.return_date).toLocaleDateString('ar-EG')}</td>
                      <td className="px-6 py-4 font-medium">
                        <div>{ret.supplier_name}</div>
                        <div className="text-xs text-gray-400">{ret.supplier_code}</div>
                      </td>
                      <td className="px-6 py-4 text-gray-500">{ret.warehouse_name}</td>
                      <td className="px-6 py-4 font-bold text-gray-900">{ret.total.toLocaleString()} ج.م</td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 w-fit ${
                          ret.status === 'posted' 
                            ? 'bg-emerald-100 text-emerald-700 border border-emerald-200' 
                            : ret.status === 'cancelled'
                            ? 'bg-rose-100 text-rose-700 border border-rose-200'
                            : 'bg-amber-100 text-amber-700 border border-amber-200'
                        }`}>
                          {ret.status === 'posted' && <Check className="w-3 h-3" />}
                          {getStatusLabel(ret.status)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <div className="flex justify-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setSelectedReturn(ret)}
                            title="عرض التفاصيل"
                            className="hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          {ret.status === 'draft' ? (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handlePostReturn(ret.id)}
                                title="ترحيل المرتجع"
                                className="hover:bg-emerald-50 hover:text-emerald-600 hover:border-emerald-200"
                              >
                                <Check className="h-4 w-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => handleDeleteReturn(ret.id)}
                                title="حذف المرتجع"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </>
                          ) : (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                title="طباعة"
                                className="hover:bg-purple-50 hover:text-purple-600 hover:border-purple-200"
                              >
                                <Printer className="h-4 w-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                title="تصدير"
                                className="hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200"
                              >
                                <Download className="h-4 w-4" />
                              </Button>
                            </>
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

        {/* نافذة إضافة مرتجع */}
        {showAddModal && (
          <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in p-4">
            <Card className="w-full max-w-4xl shadow-2xl border-0 overflow-hidden rounded-2xl animate-slide-in">
              <CardHeader className="bg-gradient-to-r from-blue-500 to-blue-600 text-white p-6">
                <CardTitle className="text-xl flex items-center gap-2">
                  <Plus className="w-5 h-5" />
                  إضافة مرتجع شراء جديد
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6 bg-gray-50 max-h-[75vh] overflow-y-auto custom-scrollbar">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-6">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700">التاريخ</label>
                    <Input 
                      type="date" 
                      value={newReturn.return_date}
                      onChange={(e) => setNewReturn({ ...newReturn, return_date: e.target.value })}
                      className="bg-white rounded-xl h-11 border-gray-200"
                    />
                  </div>
                  <div className="space-y-2 lg:col-span-2">
                    <label className="text-sm font-semibold text-gray-700">المورد</label>
                    <Select 
                      value={newReturn.supplier_id} 
                      onValueChange={(value) => setNewReturn({ ...newReturn, supplier_id: value })}
                    >
                      <SelectTrigger className="bg-white rounded-xl h-11 border-gray-200">
                        <SelectValue placeholder="اختر المورد" />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl shadow-lg border-0">
                        {suppliers && suppliers.map(s => (
                          <SelectItem key={s.id} value={s.id.toString()}>
                            {s.code} - {s.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2 lg:col-span-2">
                    <label className="text-sm font-semibold text-gray-700">المخزن</label>
                    <Select 
                      value={newReturn.warehouse_id} 
                      onValueChange={(value) => setNewReturn({ ...newReturn, warehouse_id: value })}
                    >
                      <SelectTrigger className="bg-white rounded-xl h-11 border-gray-200">
                        <SelectValue placeholder="اختر المخزن" />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl shadow-lg border-0">
                        {warehouses && warehouses.map(w => (
                          <SelectItem key={w.id} value={w.id.toString()}>
                            {w.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2 lg:col-span-2">
                    <label className="text-sm font-semibold text-gray-700">ملاحظات</label>
                    <Input
                      value={newReturn.notes}
                      onChange={(e) => setNewReturn({ ...newReturn, notes: e.target.value })}
                      placeholder="ملاحظات اختيارية" 
                      className="bg-white rounded-xl h-11 border-gray-200"
                    />
                  </div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm mb-6">
                  <div className="flex justify-between items-center mb-4">
                    <label className="block text-sm font-semibold text-gray-700">أصناف المرتجع</label>
                    <Button size="sm" onClick={handleAddDetail} className="rounded-lg bg-blue-100 text-blue-700 hover:bg-blue-200 shadow-none">
                      <Plus className="w-4 h-4 ml-1" />
                      إضافة صنف
                    </Button>
                  </div>
                  
                  {/* رأس الجدول */}
                  <div className="grid grid-cols-12 gap-3 mb-2 text-xs font-semibold text-gray-500 bg-gray-50 p-2 rounded-lg">
                    <div className="col-span-4 md:col-span-3">الصنف</div>
                    <div className="col-span-2 md:col-span-2">الكمية</div>
                    <div className="col-span-2 md:col-span-2">سعر الوحدة</div>
                    <div className="col-span-2 md:col-span-2">الخصم %</div>
                    <div className="col-span-1 md:col-span-1">الضريبة %</div>
                    <div className="col-span-1 md:col-span-1">إجراء</div>
                  </div>

                  {newReturn.details.map((detail, index) => (
                    <div key={index} className="grid grid-cols-12 gap-3 mb-3 items-center">
                      <div className="col-span-4 md:col-span-3">
                        <Select 
                          value={detail.product_id} 
                          onValueChange={(value) => handleDetailChange(index, 'product_id', value)}
                        >
                          <SelectTrigger className="h-10 bg-gray-50 border-gray-200">
                            <SelectValue placeholder="اختر الصنف" />
                          </SelectTrigger>
                          <SelectContent>
                            {products && products.map(p => (
                              <SelectItem key={p.id} value={p.id.toString()}>
                                {p.code} - {p.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="col-span-2 md:col-span-2">
                        <Input
                          type="number"
                          placeholder="الكمية"
                          value={detail.quantity}
                          onChange={(e) => handleDetailChange(index, 'quantity', e.target.value)}
                          className="h-10 bg-gray-50 border-gray-200"
                          min="1"
                        />
                      </div>
                      <div className="col-span-2 md:col-span-2">
                        <Input
                          type="number"
                          placeholder="السعر"
                          value={detail.unit_price}
                          onChange={(e) => handleDetailChange(index, 'unit_price', e.target.value)}
                          className="h-10 bg-gray-50 border-gray-200"
                          min="0"
                          step="0.01"
                        />
                      </div>
                      <div className="col-span-2 md:col-span-2">
                        <Input
                          type="number"
                          placeholder="خصم %"
                          value={detail.discount}
                          onChange={(e) => handleDetailChange(index, 'discount', e.target.value)}
                          className="h-10 bg-gray-50 border-gray-200"
                          min="0"
                          max="100"
                          step="0.1"
                        />
                      </div>
                      <div className="col-span-1 md:col-span-1">
                        <Input
                          type="number"
                          placeholder="ضريبة %"
                          value={detail.tax_rate}
                          onChange={(e) => handleDetailChange(index, 'tax_rate', e.target.value)}
                          className="h-10 bg-gray-50 border-gray-200"
                          min="0"
                          max="100"
                          step="0.1"
                        />
                      </div>
                      <div className="col-span-1 md:col-span-1">
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleRemoveDetail(index)}
                          className="h-10 w-10 p-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                  <Button 
                    variant="outline" 
                    onClick={() => setShowAddModal(false)}
                    className="rounded-xl px-6"
                  >
                    إلغاء
                  </Button>
                  <Button 
                    onClick={handleSubmit}
                    disabled={newReturn.details.length === 0}
                    className="rounded-xl px-6 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700"
                  >
                    حفظ المرتجع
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