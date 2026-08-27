'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Package, Warehouse, Search, Filter } from 'lucide-react';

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
    try {
      const response = await fetch('/api/inventory-movements');
      const data = await response.json();
      setMovements(data);
    } catch (error) {
      console.error('Error fetching movements:', error);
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

  const fetchWarehouses = async () => {
    try {
      const response = await fetch('/api/warehouses');
      const data = await response.json();
      setWarehouses(data);
    } catch (error) {
      console.error('Error fetching warehouses:', error);
    }
  };

  const filterMovements = () => {
    let filtered = [...movements];

    if (searchTerm) {
      filtered = filtered.filter(m => 
        m.product_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        m.product_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        m.warehouse_name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (filterWarehouse) {
      filtered = filtered.filter(m => m.warehouse_id === parseInt(filterWarehouse));
    }

    if (filterMovementType) {
      filtered = filtered.filter(m => m.movement_type === filterMovementType);
    }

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
    <div className="container mx-auto p-6" dir="rtl">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Package className="w-8 h-8" />
          إدارة المخزون
        </h1>
        <div className="flex gap-2">
          <Button onClick={() => setShowAddMovement(true)} className="flex items-center gap-2">
            <Plus className="w-4 h-4" />
            حركة مخزون
          </Button>
          <Button onClick={() => setShowTransfer(true)} variant="outline" className="flex items-center gap-2">
            <Warehouse className="w-4 h-4" />
            تحويل
          </Button>
        </div>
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
                  placeholder="ابحث بالصنف أو الكود أو المخزن..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pr-10"
                />
              </div>
            </div>
            <div className="w-48">
              <label className="block text-sm font-medium mb-2">المخزن</label>
              <Select value={filterWarehouse} onValueChange={setFilterWarehouse}>
                <SelectTrigger>
                  <SelectValue placeholder="كل المخازن" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">كل المخازن</SelectItem>
                  {warehouses.map(wh => (
                    <SelectItem key={wh.id} value={wh.id.toString()}>
                      {wh.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="w-48">
              <label className="block text-sm font-medium mb-2">نوع الحركة</label>
              <Select value={filterMovementType} onValueChange={setFilterMovementType}>
                <SelectTrigger>
                  <SelectValue placeholder="كل الحركات" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">كل الحركات</SelectItem>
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
      <Card>
        <CardHeader>
          <CardTitle>حركات المخزون</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-right p-3 font-medium">التاريخ</th>
                  <th className="text-right p-3 font-medium">الصنف</th>
                  <th className="text-right p-3 font-medium">المخزن</th>
                  <th className="text-right p-3 font-medium">نوع الحركة</th>
                  <th className="text-right p-3 font-medium">الكمية</th>
                  <th className="text-right p-3 font-medium">التكلفة</th>
                  <th className="text-right p-3 font-medium">ملاحظات</th>
                </tr>
              </thead>
              <tbody>
                {filteredMovements.map((movement) => (
                  <tr key={movement.id} className="border-b hover:bg-gray-50">
                    <td className="p-3">
                      {new Date(movement.created_at).toLocaleDateString('ar-EG')}
                    </td>
                    <td className="p-3">
                      <div>
                        <div className="font-medium">{movement.product_name}</div>
                        <div className="text-sm text-gray-500">{movement.product_code}</div>
                      </div>
                    </td>
                    <td className="p-3">
                      <div>
                        <div className="font-medium">{movement.warehouse_name}</div>
                        <div className="text-sm text-gray-500">{movement.warehouse_code}</div>
                      </div>
                    </td>
                    <td className="p-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getMovementTypeColor(movement.movement_type)}`}>
                        {getMovementTypeLabel(movement.movement_type)}
                      </span>
                    </td>
                    <td className="p-3 font-medium">
                      {movement.quantity > 0 ? '+' : ''}{movement.quantity}
                    </td>
                    <td className="p-3">
                      {movement.total_cost.toFixed(2)}
                    </td>
                    <td className="p-3 text-sm text-gray-500">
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
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle>إضافة حركة مخزون</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">الصنف</label>
                <Select 
                  value={newMovement.product_id} 
                  onValueChange={(value) => setNewMovement({ ...newMovement, product_id: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="اختر الصنف" />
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
              <div>
                <label className="block text-sm font-medium mb-2">المخزن</label>
                <Select 
                  value={newMovement.warehouse_id} 
                  onValueChange={(value) => setNewMovement({ ...newMovement, warehouse_id: value })}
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
                <label className="block text-sm font-medium mb-2">نوع الحركة</label>
                <Select 
                  value={newMovement.movement_type} 
                  onValueChange={(value) => setNewMovement({ ...newMovement, movement_type: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="اختر نوع الحركة" />
                  </SelectTrigger>
                  <SelectContent>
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
              <div>
                <label className="block text-sm font-medium mb-2">الكمية</label>
                <Input
                  type="number"
                  value={newMovement.quantity}
                  onChange={(e) => setNewMovement({ ...newMovement, quantity: e.target.value })}
                  placeholder="أدخل الكمية"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">سعر الوحدة</label>
                <Input
                  type="number"
                  value={newMovement.unit_cost}
                  onChange={(e) => setNewMovement({ ...newMovement, unit_cost: e.target.value })}
                  placeholder="أدخل سعر الوحدة"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">ملاحظات</label>
                <Input
                  value={newMovement.notes}
                  onChange={(e) => setNewMovement({ ...newMovement, notes: e.target.value })}
                  placeholder="ملاحظات اختيارية"
                />
              </div>
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setShowAddMovement(false)}>
                  إلغاء
                </Button>
                <Button onClick={handleAddMovement}>
                  إضافة
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* نافذة التحويل */}
      {showTransfer && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <CardHeader>
              <CardTitle>تحويل مخزون</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">من المخزن</label>
                  <Select 
                    value={transfer.from_warehouse_id} 
                    onValueChange={(value) => setTransfer({ ...transfer, from_warehouse_id: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="اختر المخزن المصدر" />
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
                  <label className="block text-sm font-medium mb-2">إلى المخزن</label>
                  <Select 
                    value={transfer.to_warehouse_id} 
                    onValueChange={(value) => setTransfer({ ...transfer, to_warehouse_id: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="اختر المخزن المستهدف" />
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
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">تاريخ التحويل</label>
                <Input
                  type="date"
                  value={transfer.transfer_date}
                  onChange={(e) => setTransfer({ ...transfer, transfer_date: e.target.value })}
                />
              </div>
              
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-sm font-medium">الأصناف</label>
                  <Button size="sm" onClick={handleAddTransferDetail}>
                    <Plus className="w-4 h-4" />
                    إضافة صنف
                  </Button>
                </div>
                {transfer.details.map((detail, index) => (
                  <div key={index} className="grid grid-cols-12 gap-2 mb-2">
                    <div className="col-span-5">
                      <Select 
                        value={detail.product_id} 
                        onValueChange={(value) => handleTransferDetailChange(index, 'product_id', value)}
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
                    <div className="col-span-3">
                      <Input
                        type="number"
                        placeholder="الكمية"
                        value={detail.quantity}
                        onChange={(e) => handleTransferDetailChange(index, 'quantity', e.target.value)}
                      />
                    </div>
                    <div className="col-span-3">
                      <Input
                        type="number"
                        placeholder="التكلفة"
                        value={detail.unit_cost}
                        onChange={(e) => handleTransferDetailChange(index, 'unit_cost', e.target.value)}
                      />
                    </div>
                    <div className="col-span-1">
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleRemoveTransferDetail(index)}
                      >
                        ×
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">ملاحظات</label>
                <Input
                  value={transfer.notes}
                  onChange={(e) => setTransfer({ ...transfer, notes: e.target.value })}
                  placeholder="ملاحظات اختيارية"
                />
              </div>
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setShowTransfer(false)}>
                  إلغاء
                </Button>
                <Button onClick={handleTransfer}>
                  تنفيذ التحويل
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}