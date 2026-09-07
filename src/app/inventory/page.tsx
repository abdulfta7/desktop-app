'use client';

import { useState, useEffect } from 'react';
import { Layout } from '@/components/layout/layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Package, Warehouse, Search, Filter } from 'lucide-react';
import { safeFetchArray, safeFetch, ensureArray, safeFilter } from '@/lib/utils/data-helpers';

interface Product {
  id: number;
  code: string;
  name: string;
  barcode?: string;
  average_cost: number;
}

interface Warehouse {
  id: number;
  code: string;
  name: string;
  location?: string;
}

interface InventoryMovement {
  id: number;
  product_id: number;
  warehouse_id: number;
  movement_type: string;
  quantity: number;
  unit_cost: number;
  total_cost: number;
  notes?: string;
  created_at: string;
  product_name: string;
  product_code: string;
  warehouse_name: string;
  warehouse_code: string;
}

export default function InventoryPage() {
  const [movements, setMovements] = useState<InventoryMovement[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [filteredMovements, setFilteredMovements] = useState<InventoryMovement[]>([]);
  const [showAddMovement, setShowAddMovement] = useState(false);
  const [showTransfer, setShowTransfer] = useState(false);
  
  // فلاتر البحث
  const [searchTerm, setSearchTerm] = useState('');
  const [filterWarehouse, setFilterWarehouse] = useState<string>('');
  const [filterMovementType, setFilterMovementType] = useState<string>('');

  // نموذج إضافة حركة
  const [newMovement, setNewMovement] = useState({
    product_id: '',
    warehouse_id: '',
    movement_type: '',
    quantity: '',
    unit_cost: '',
    notes: ''
  });

  // نموذج التحويل
  const [transfer, setTransfer] = useState({
    from_warehouse_id: '',
    to_warehouse_id: '',
    transfer_date: new Date().toISOString().split('T')[0],
    notes: '',
    details: [] as Array<{ product_id: string; quantity: string; unit_cost: string }>
  });

  useEffect(() => {
    fetchMovements();
    fetchProducts();
    fetchWarehouses();
  }, []);

  useEffect(() => {
    filterMovements();
  }, [movements, searchTerm, filterWarehouse, filterMovementType]);

  const fetchMovements = async () => {
    const data = await safeFetchArray<InventoryMovement>('/api/inventory-movements');
    setMovements(data);
  };

  const fetchProducts = async () => {
    const data = await safeFetchArray<Product>('/api/products');
    setProducts(data);
  };

  const fetchWarehouses = async () => {
    const data = await safeFetchArray<Warehouse>('/api/warehouses');
    setWarehouses(data.success ? data.data : (Array.isArray(data) ? data : []));
  };

  const filterMovements = () => {
    let filtered = safeFilter(movements, m => {
      const matchesSearch = !searchTerm || 
        m.product_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        m.product_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        m.warehouse_name.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesWarehouse = !filterWarehouse || m.warehouse_id === parseInt(filterWarehouse);
      const matchesMovementType = !filterMovementType || m.movement_type === filterMovementType;

      return matchesSearch && matchesWarehouse && matchesMovementType;
    });

    setFilteredMovements(filtered);
  };

  const handleAddMovement = async () => {
    try {
      const response = await fetch('/api/inventory-movements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_id: parseInt(newMovement.product_id),
          warehouse_id: parseInt(newMovement.warehouse_id),
          movement_type: newMovement.movement_type,
          quantity: parseFloat(newMovement.quantity),
          unit_cost: parseFloat(newMovement.unit_cost) || 0,
          notes: newMovement.notes
        })
      });

      if (response.ok) {
        setShowAddMovement(false);
        setNewMovement({
          product_id: '',
          warehouse_id: '',
          movement_type: '',
          quantity: '',
          unit_cost: '',
          notes: ''
        });
        fetchMovements();
      }
    } catch (error) {
      console.error('Error adding movement:', error);
    }
  };

  const handleAddTransferDetail = () => {
    setTransfer({
      ...transfer,
      details: [...transfer.details, { product_id: '', quantity: '', unit_cost: '' }]
    });
  };

  const handleTransferDetailChange = (index: number, field: string, value: string) => {
    const newDetails = [...transfer.details];
    newDetails[index] = { ...newDetails[index], [field]: value };
    setTransfer({ ...transfer, details: newDetails });
  };

  const handleRemoveTransferDetail = (index: number) => {
    const newDetails = transfer.details.filter((_, i) => i !== index);
    setTransfer({ ...transfer, details: newDetails });
  };

  const handleTransfer = async () => {
    try {
      const response = await fetch('/api/transfers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transfer_date: transfer.transfer_date,
          from_type: 'warehouse',
          from_id: parseInt(transfer.from_warehouse_id),
          to_type: 'warehouse',
          to_id: parseInt(transfer.to_warehouse_id),
          notes: transfer.notes,
          details: transfer.details.map(d => ({
            product_id: parseInt(d.product_id),
            quantity: parseFloat(d.quantity),
            unit_cost: parseFloat(d.unit_cost) || 0
          }))
        })
      });

      if (response.ok) {
        setShowTransfer(false);
        setTransfer({
          from_warehouse_id: '',
          to_warehouse_id: '',
          transfer_date: new Date().toISOString().split('T')[0],
          notes: '',
          details: []
        });
        fetchMovements();
      }
    } catch (error) {
      console.error('Error creating transfer:', error);
    }
  };

  const getMovementTypeLabel = (type: string) => {
    const labels: { [key: string]: string } = {
      'opening': 'رصيد افتتاحي',
      'purchase': 'شراء',
      'sale': 'بيع',
      'purchase_return': 'مرتجع شراء',
      'sale_return': 'مرتجع بيع',
      'transfer': 'تحويل',
      'adjustment': 'تعديل',
      'count': 'جرد'
    };
    return labels[type] || type;
  };

  const getMovementTypeColor = (type: string) => {
    const colors: { [key: string]: string } = {
      'opening': 'bg-blue-100 text-blue-800',
      'purchase': 'bg-green-100 text-green-800',
      'sale': 'bg-red-100 text-red-800',
      'purchase_return': 'bg-yellow-100 text-yellow-800',
      'sale_return': 'bg-orange-100 text-orange-800',
      'transfer': 'bg-purple-100 text-purple-800',
      'adjustment': 'bg-gray-100 text-gray-800',
      'count': 'bg-indigo-100 text-indigo-800'
    };
    return colors[type] || 'bg-gray-100 text-gray-800';
  };

  return (
    <Layout>
      <div className="space-y-6 animate-fade-in p-2">
        {/* Header Section */}
        <div className="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3 text-gray-800">
              <div className="bg-indigo-100 p-2 rounded-xl">
                <Package className="w-8 h-8 text-indigo-600" />
              </div>
              <span className="text-gradient">إدارة المخزون</span>
            </h1>
            <p className="text-gray-500 mt-1 mr-14">تتبع الحركات وإدارة المستودعات</p>
          </div>
          <div className="flex gap-3">
            <Button onClick={() => setShowAddMovement(true)} className="flex items-center gap-2 bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 shadow-md hover:shadow-lg transition-all rounded-xl px-5 h-11">
              <Plus className="w-5 h-5 ml-1" />
              حركة مخزون
            </Button>
            <Button onClick={() => setShowTransfer(true)} variant="outline" className="flex items-center gap-2 rounded-xl px-5 h-11 border-indigo-200 text-indigo-700 hover:bg-indigo-50">
              <Warehouse className="w-5 h-5 ml-1" />
              تحويل
            </Button>
          </div>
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
                  placeholder="ابحث بالصنف أو الكود أو المخزن..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pr-12 h-12 bg-gray-50 border-gray-200 focus:bg-white rounded-xl transition-all shadow-sm"
                />
              </div>
            </div>
            <div className="w-full md:w-56">
              <label className="block text-sm font-medium text-gray-600 mb-2">تصفية حسب المخزن</label>
              <Select value={filterWarehouse} onValueChange={setFilterWarehouse}>
                <SelectTrigger className="h-12 bg-gray-50 border-gray-200 rounded-xl shadow-sm">
                  <SelectValue placeholder="كل المخازن" />
                </SelectTrigger>
                <SelectContent className="rounded-xl shadow-lg border-0">
                  <SelectItem value="all_warehouses">كل المخازن</SelectItem>
                  {warehouses.map(wh => (
                    <SelectItem key={wh.id} value={wh.id.toString()}>
                      {wh.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="w-full md:w-56">
              <label className="block text-sm font-medium text-gray-600 mb-2">نوع الحركة</label>
              <Select value={filterMovementType} onValueChange={setFilterMovementType}>
                <SelectTrigger className="h-12 bg-gray-50 border-gray-200 rounded-xl shadow-sm">
                  <SelectValue placeholder="كل الحركات" />
                </SelectTrigger>
                <SelectContent className="rounded-xl shadow-lg border-0">
                  <SelectItem value="all_movements">كل الحركات</SelectItem>
                  <SelectItem value="opening">رصيد افتتاحي</SelectItem>
                  <SelectItem value="purchase">شراء</SelectItem>
                  <SelectItem value="sale">بيع</SelectItem>
                  <SelectItem value="purchase_return">مرتجع شراء</SelectItem>
                  <SelectItem value="sale_return">مرتجع بيع</SelectItem>
                  <SelectItem value="transfer">تحويل</SelectItem>
                  <SelectItem value="adjustment">تعديل</SelectItem>
                  <SelectItem value="count">جرد</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* جدول حركات المخزون */}
      <Card className="card-premium overflow-hidden border-0">
        <CardHeader className="bg-gray-50/50 border-b border-gray-100 py-4">
          <CardTitle className="text-lg font-semibold text-gray-700 flex items-center gap-2">
            <Filter className="w-5 h-5 text-gray-400" />
            سجل حركات المخزون
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-right">
              <thead className="bg-gray-50/80 text-gray-600 font-medium">
                <tr>
                  <th className="px-6 py-4 rounded-tr-lg">التاريخ</th>
                  <th className="px-6 py-4">الصنف</th>
                  <th className="px-6 py-4">المخزن</th>
                  <th className="px-6 py-4">نوع الحركة</th>
                  <th className="px-6 py-4">الكمية</th>
                  <th className="px-6 py-4">التكلفة</th>
                  <th className="px-6 py-4 rounded-tl-lg">ملاحظات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {filteredMovements.map((movement) => (
                  <tr key={movement.id} className="hover:bg-indigo-50/30 transition-colors group">
                    <td className="px-6 py-4 text-gray-500">
                      {new Date(movement.created_at).toLocaleDateString('ar-EG')}
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <div className="font-semibold text-gray-800">{movement.product_name}</div>
                        <div className="text-xs text-gray-500 mt-0.5">{movement.product_code}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <div className="font-semibold text-gray-700">{movement.warehouse_name}</div>
                        <div className="text-xs text-gray-500 mt-0.5">{movement.warehouse_code}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1.5 rounded-full text-xs font-semibold ${getMovementTypeColor(movement.movement_type)} border ${getMovementTypeColor(movement.movement_type).replace('bg-', 'border-').replace('100', '200')}`}>
                        {getMovementTypeLabel(movement.movement_type)}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-bold text-gray-900 text-base">
                      <span className={movement.quantity > 0 ? 'text-emerald-600' : 'text-rose-600'}>
                        {movement.quantity > 0 ? '+' : ''}{movement.quantity}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-medium text-gray-700">
                      {movement.total_cost.toFixed(2)}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500 max-w-[200px] truncate">
                      {movement.notes || '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* نافذة إضافة حركة مخزون */}
      {showAddMovement && (
        <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in p-4">
          <Card className="w-full max-w-xl shadow-2xl border-0 overflow-hidden rounded-2xl animate-slide-in">
            <CardHeader className="bg-gradient-to-r from-indigo-500 to-indigo-600 text-white p-6">
              <CardTitle className="text-xl flex items-center gap-2">
                <Plus className="w-5 h-5" />
                إضافة حركة مخزون
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 bg-gray-50 max-h-[70vh] overflow-y-auto custom-scrollbar">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-2 md:col-span-2">
                  <label className="text-sm font-semibold text-gray-700">الصنف</label>
                  <Select 
                    value={newMovement.product_id} 
                    onValueChange={(value) => setNewMovement({ ...newMovement, product_id: value })}
                  >
                    <SelectTrigger className="bg-white rounded-xl h-11 border-gray-200">
                      <SelectValue placeholder="اختر الصنف" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl shadow-lg border-0">
                      {products.map(p => (
                        <SelectItem key={p.id} value={p.id.toString()}>
                          {p.code} - {p.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700">المخزن</label>
                  <Select 
                    value={newMovement.warehouse_id} 
                    onValueChange={(value) => setNewMovement({ ...newMovement, warehouse_id: value })}
                  >
                    <SelectTrigger className="bg-white rounded-xl h-11 border-gray-200">
                      <SelectValue placeholder="اختر المخزن" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl shadow-lg border-0">
                      {warehouses.map(w => (
                        <SelectItem key={w.id} value={w.id.toString()}>
                          {w.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700">نوع الحركة</label>
                  <Select 
                    value={newMovement.movement_type} 
                    onValueChange={(value) => setNewMovement({ ...newMovement, movement_type: value })}
                  >
                    <SelectTrigger className="bg-white rounded-xl h-11 border-gray-200">
                      <SelectValue placeholder="اختر نوع الحركة" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl shadow-lg border-0">
                      <SelectItem value="opening">رصيد افتتاحي</SelectItem>
                      <SelectItem value="purchase">شراء</SelectItem>
                      <SelectItem value="sale">بيع</SelectItem>
                      <SelectItem value="purchase_return">مرتجع شراء</SelectItem>
                      <SelectItem value="sale_return">مرتجع بيع</SelectItem>
                      <SelectItem value="adjustment">تعديل</SelectItem>
                      <SelectItem value="count">جرد</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700">الكمية</label>
                  <Input
                    type="number"
                    value={newMovement.quantity}
                    onChange={(e) => setNewMovement({ ...newMovement, quantity: e.target.value })}
                    placeholder="أدخل الكمية"
                    className="bg-white rounded-xl h-11 border-gray-200"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700">سعر الوحدة</label>
                  <Input
                    type="number"
                    value={newMovement.unit_cost}
                    onChange={(e) => setNewMovement({ ...newMovement, unit_cost: e.target.value })}
                    placeholder="أدخل سعر الوحدة"
                    className="bg-white rounded-xl h-11 border-gray-200"
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <label className="text-sm font-semibold text-gray-700">ملاحظات</label>
                  <Input
                    value={newMovement.notes}
                    onChange={(e) => setNewMovement({ ...newMovement, notes: e.target.value })}
                    placeholder="ملاحظات اختيارية"
                    className="bg-white rounded-xl h-11 border-gray-200"
                  />
                </div>
              </div>
              <div className="flex gap-3 justify-end mt-8 pt-6 border-t border-gray-200">
                <Button variant="outline" onClick={() => setShowAddMovement(false)} className="rounded-xl px-6 h-11 font-medium text-gray-600 bg-white">
                  إلغاء
                </Button>
                <Button onClick={handleAddMovement} className="rounded-xl px-8 h-11 font-medium bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-200">
                  إضافة الحركة
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* نافذة التحويل */}
      {showTransfer && (
        <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in p-4">
          <Card className="w-full max-w-3xl shadow-2xl border-0 overflow-hidden rounded-2xl animate-slide-in">
            <CardHeader className="bg-gradient-to-r from-purple-500 to-purple-600 text-white p-6">
              <CardTitle className="text-xl flex items-center gap-2">
                <Warehouse className="w-5 h-5" />
                تحويل مخزون
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 bg-gray-50 max-h-[70vh] overflow-y-auto custom-scrollbar">
              <div className="grid grid-cols-2 gap-5 mb-6">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700">من المخزن</label>
                  <Select 
                    value={transfer.from_warehouse_id} 
                    onValueChange={(value) => setTransfer({ ...transfer, from_warehouse_id: value })}
                  >
                    <SelectTrigger className="bg-white rounded-xl h-11 border-gray-200">
                      <SelectValue placeholder="اختر المخزن المصدر" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl shadow-lg border-0">
                      {warehouses.map(w => (
                        <SelectItem key={w.id} value={w.id.toString()}>
                          {w.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700">إلى المخزن</label>
                  <Select 
                    value={transfer.to_warehouse_id} 
                    onValueChange={(value) => setTransfer({ ...transfer, to_warehouse_id: value })}
                  >
                    <SelectTrigger className="bg-white rounded-xl h-11 border-gray-200">
                      <SelectValue placeholder="اختر المخزن المستهدف" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl shadow-lg border-0">
                      {warehouses.map(w => (
                        <SelectItem key={w.id} value={w.id.toString()}>
                          {w.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2 mb-6">
                <label className="text-sm font-semibold text-gray-700">تاريخ التحويل</label>
                <Input
                  type="date"
                  value={transfer.transfer_date}
                  onChange={(e) => setTransfer({ ...transfer, transfer_date: e.target.value })}
                  className="bg-white rounded-xl h-11 border-gray-200"
                />
              </div>
              
              <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm mb-6">
                <div className="flex justify-between items-center mb-4">
                  <label className="block text-sm font-semibold text-gray-700">أصناف التحويل</label>
                  <Button size="sm" onClick={handleAddTransferDetail} className="rounded-lg bg-purple-100 text-purple-700 hover:bg-purple-200 shadow-none">
                    <Plus className="w-4 h-4 ml-1" />
                    إضافة صنف
                  </Button>
                </div>
                {transfer.details.map((detail, index) => (
                  <div key={index} className="grid grid-cols-12 gap-3 mb-3 items-center">
                    <div className="col-span-5">
                      <Select 
                        value={detail.product_id} 
                        onValueChange={(value) => handleTransferDetailChange(index, 'product_id', value)}
                      >
                        <SelectTrigger className="h-10 bg-gray-50 border-gray-200">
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
                    <div className="col-span-3">
                      <Input
                        type="number"
                        placeholder="الكمية"
                        value={detail.quantity}
                        onChange={(e) => handleTransferDetailChange(index, 'quantity', e.target.value)}
                        className="h-10 bg-gray-50 border-gray-200"
                      />
                    </div>
                    <div className="col-span-3">
                      <Input
                        type="number"
                        placeholder="التكلفة"
                        value={detail.unit_cost}
                        onChange={(e) => handleTransferDetailChange(index, 'unit_cost', e.target.value)}
                        className="h-10 bg-gray-50 border-gray-200"
                      />
                    </div>
                    <div className="col-span-1 text-left">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-rose-500 hover:bg-rose-50 hover:text-rose-700 h-10 w-10 p-0 rounded-lg"
                        onClick={() => handleRemoveTransferDetail(index)}
                      >
                        ×
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">ملاحظات</label>
                <Input
                  value={transfer.notes}
                  onChange={(e) => setTransfer({ ...transfer, notes: e.target.value })}
                  placeholder="ملاحظات اختيارية"
                  className="bg-white rounded-xl h-11 border-gray-200"
                />
              </div>
              <div className="flex gap-3 justify-end mt-8 pt-6 border-t border-gray-200">
                <Button variant="outline" onClick={() => setShowTransfer(false)} className="rounded-xl px-6 h-11 font-medium text-gray-600 bg-white">
                  إلغاء
                </Button>
                <Button onClick={handleTransfer} className="rounded-xl px-8 h-11 font-medium bg-purple-600 hover:bg-purple-700 text-white shadow-md shadow-purple-200">
                  تنفيذ التحويل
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