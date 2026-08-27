'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeftRight, Plus, Check, Trash2, Search, Filter } from 'lucide-react';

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
    try {
      const response = await fetch('/api/purchase-returns');
      const data = await response.json();
      setPurchaseReturns(data);
    } catch (error) {
      console.error('Error fetching purchase returns:', error);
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

  const fetchWarehouses = async () => {
    try {
      const response = await fetch('/api/warehouses');
      const data = await response.json();
      setWarehouses(data);
    } catch (error) {
      console.error('Error fetching warehouses:', error);
    }
  };

  const fetchProducts = async () => {
    try {
      const response = await fetch('/api/products');
      const data = await response.json();
      setProducts(data);
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };

  const filterReturns = () => {
    if (!searchTerm && !filterStatus) {
      return purchaseReturns;
    }

    return purchaseReturns.filter(ret => {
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

  const filteredReturns = filterReturns();

  return (
    <div className="container mx-auto p-6" dir="rtl">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <ArrowLeftRight className="w-8 h-8" />
          مرتجعات الشراء
        </h1>
        <Button onClick={handleAddReturn} className="flex items-center gap-2">
          <Plus className="w-4 h-4" />
          مرتجع جديد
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
                  placeholder="ابحث برقم المرتجع أو المورد..."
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

      {/* جدول مرتجعات الشراء */}
      <Card>
        <CardHeader>
          <CardTitle>قائمة مرتجعات الشراء</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-right p-3 font-medium">رقم المرتجع</th>
                  <th className="text-right p-3 font-medium">التاريخ</th>
                  <th className="text-right p-3 font-medium">المورد</th>
                  <th className="text-right p-3 font-medium">المخزن</th>
                  <th className="text-right p-3 font-medium">الإجمالي</th>
                  <th className="text-right p-3 font-medium">الحالة</th>
                  <th className="text-right p-3 font-medium">إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {filteredReturns.map((ret) => (
                  <tr key={ret.id} className="border-b hover:bg-gray-50">
                    <td className="p-3 font-medium">{ret.return_number}</td>
                    <td className="p-3">
                      {new Date(ret.return_date).toLocaleDateString('ar-EG')}
                    </td>
                    <td className="p-3">
                      <div className="font-medium">{ret.supplier_name}</div>
                      <div className="text-sm text-gray-500">{ret.supplier_code}</div>
                    </td>
                    <td className="p-3">{ret.warehouse_name}</td>
                    <td className="p-3 font-medium">{ret.total.toFixed(2)}</td>
                    <td className="p-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(ret.status)}`}>
                        {getStatusLabel(ret.status)}
                      </span>
                    </td>
                    <td className="p-3">
                      <div className="flex gap-2">
                        {ret.status === 'draft' && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handlePostReturn(ret.id)}
                            title="ترحيل"
                          >
                            <Check className="w-4 h-4 text-green-600" />
                          </Button>
                        )}
                        {ret.status === 'draft' && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDeleteReturn(ret.id)}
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

      {/* نافذة إضافة مرتجع */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <Card className="w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <CardHeader>
              <CardTitle>إضافة مرتجع شراء جديد</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">التاريخ</label>
                  <Input
                    type="date"
                    value={newReturn.return_date}
                    onChange={(e) => setNewReturn({ ...newReturn, return_date: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">المورد</label>
                  <Select 
                    value={newReturn.supplier_id} 
                    onValueChange={(value) => setNewReturn({ ...newReturn, supplier_id: value })}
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
                  <label className="block text-sm font-medium mb-2">المخزن</label>
                  <Select 
                    value={newReturn.warehouse_id} 
                    onValueChange={(value) => setNewReturn({ ...newReturn, warehouse_id: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="اختر المخزن" />
                    </SelectTrigger>
                    <SelectContent>
                      {warehouses.map(w => (
                        <SelectItem key={w.id} value={w.id.toString()}>
                          {w.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">ملاحظات</label>
                  <Input
                    value={newReturn.notes}
                    onChange={(e) => setNewReturn({ ...newReturn, notes: e.target.value })}
                    placeholder="ملاحظات اختيارية"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-sm font-medium">الأصناف</label>
                  <Button size="sm" onClick={handleAddDetail}>
                    <Plus className="w-4 h-4" />
                    إضافة صنف
                  </Button>
                </div>
                {newReturn.details.map((detail, index) => (
                  <div key={index} className="grid grid-cols-12 gap-2 mb-2">
                    <div className="col-span-3">
                      <Select 
                        value={detail.product_id} 
                        onValueChange={(value) => handleDetailChange(index, 'product_id', value)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="الصنف" />
                        </SelectTrigger>
                        <SelectContent>
                          {products.map(p => (
                            <SelectItem key={p.id} value={p.id.toString()}>
                              {p.code} - {p.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="col-span-2">
                      <Input
                        type="number"
                        placeholder="الكمية"
                        value={detail.quantity}
                        onChange={(e) => handleDetailChange(index, 'quantity', e.target.value)}
                      />
                    </div>
                    <div className="col-span-2">
                      <Input
                        type="number"
                        placeholder="السعر"
                        value={detail.unit_price}
                        onChange={(e) => handleDetailChange(index, 'unit_price', e.target.value)}
                      />
                    </div>
                    <div className="col-span-2">
                      <Input
                        type="number"
                        placeholder="خصم%"
                        value={detail.discount}
                        onChange={(e) => handleDetailChange(index, 'discount', e.target.value)}
                      />
                    </div>
                    <div className="col-span-2">
                      <Input
                        type="number"
                        placeholder="ضريبة%"
                        value={detail.tax_rate}
                        onChange={(e) => handleDetailChange(index, 'tax_rate', e.target.value)}
                      />
                    </div>
                    <div className="col-span-1">
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleRemoveDetail(index)}
                      >
                        ×
                      </Button>
                    </div>
                  </div>
                ))}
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