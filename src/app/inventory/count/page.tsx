'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ClipboardCheck, Save, Package, Warehouse, AlertTriangle } from 'lucide-react';

interface Product {
  id: number;
  code: string;
  name: string;
  average_cost: number;
  min_stock: number;
}

interface Warehouse {
  id: number;
  code: string;
  name: string;
}

interface InventoryItem {
  product_id: number;
  product_code: string;
  product_name: string;
  unit_name?: string;
  warehouse_id: number;
  warehouse_code: string;
  warehouse_name: string;
  system_quantity: number;
  system_cost: number;
  average_cost: number;
  min_stock: number;
  counted_quantity?: number;
  difference?: number;
  notes?: string;
}

export default function InventoryCountPage() {
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [selectedWarehouse, setSelectedWarehouse] = useState<string>('');
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([]);
  const [countedItems, setCountedItems] = useState<Map<number, { counted_quantity: number; notes: string }>>(new Map());
  const [isCounting, setIsCounting] = useState(false);
  const [countDate, setCountDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    fetchWarehouses();
  }, []);

  useEffect(() => {
    if (selectedWarehouse) {
      fetchInventoryItems();
    }
  }, [selectedWarehouse]);

  const fetchWarehouses = async () => {
    try {
      const response = await fetch('/api/warehouses');
      const result = await response.json();
      if (result.success) {
        setWarehouses(result.data || []);
      } else {
        console.error('Error fetching warehouses:', result.error);
        setWarehouses([]);
      }
    } catch (error) {
      console.error('Error fetching warehouses:', error);
      setWarehouses([]);
    }
  };

  const fetchInventoryItems = async () => {
    try {
      const response = await fetch(`/api/inventory-count?warehouseId=${selectedWarehouse}`);
      const result = await response.json();
      if (result.success) {
        setInventoryItems(result.data || []);
      } else {
        console.error('Error fetching inventory items:', result.error);
        setInventoryItems([]);
      }
    } catch (error) {
      console.error('Error fetching inventory items:', error);
      setInventoryItems([]);
    }
  };

  const handleCountedQuantityChange = (productId: number, value: string) => {
    const newMap = new Map(countedItems);
    const existing = newMap.get(productId) || { counted_quantity: 0, notes: '' };
    newMap.set(productId, {
      ...existing,
      counted_quantity: parseFloat(value) || 0
    });
    setCountedItems(newMap);
  };

  const handleNotesChange = (productId: number, value: string) => {
    const newMap = new Map(countedItems);
    const existing = newMap.get(productId) || { counted_quantity: 0, notes: '' };
    newMap.set(productId, {
      ...existing,
      notes: value
    });
    setCountedItems(newMap);
  };

  const calculateDifference = (item: InventoryItem) => {
    const counted = countedItems.get(item.product_id)?.counted_quantity || item.system_quantity;
    return counted - item.system_quantity;
  };

  const getStockStatus = (item: InventoryItem) => {
    const difference = calculateDifference(item);
    if (difference === 0) return 'normal';
    if (difference > 0) return 'excess';
    return 'shortage';
  };

  const getStockStatusColor = (status: string) => {
    const colors: { [key: string]: string } = {
      'normal': 'bg-green-100 text-green-800',
      'excess': 'bg-blue-100 text-blue-800',
      'shortage': 'bg-red-100 text-red-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const getStockStatusLabel = (status: string) => {
    const labels: { [key: string]: string } = {
      'normal': 'متطابق',
      'excess': 'زيادة',
      'shortage': 'نقص'
    };
    return labels[status] || status;
  };

  const handleStartCount = () => {
    setIsCounting(true);
    // تهيئة الكميات المحسوبة بالكميات النظامية
    const initialMap = new Map<number, { counted_quantity: number; notes: string }>();
    inventoryItems.forEach(item => {
      initialMap.set(item.product_id, {
        counted_quantity: item.system_quantity,
        notes: ''
      });
    });
    setCountedItems(initialMap);
  };

  const handleSaveCount = async () => {
    try {
      const itemsToSave = inventoryItems.map(item => {
        const counted = countedItems.get(item.product_id);
        return {
          product_id: item.product_id,
          counted_quantity: counted?.counted_quantity || item.system_quantity,
          notes: counted?.notes || ''
        };
      });

      const response = await fetch('/api/inventory-count', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          warehouse_id: parseInt(selectedWarehouse),
          count_date: countDate,
          items: itemsToSave
        })
      });

      if (response.ok) {
        alert('تم حفظ الجرد بنجاح');
        setIsCounting(false);
        setCountedItems(new Map());
        fetchInventoryItems();
      }
    } catch (error) {
      console.error('Error saving count:', error);
      alert('حدث خطأ أثناء حفظ الجرد');
    }
  };

  const handleCancelCount = () => {
    setIsCounting(false);
    setCountedItems(new Map());
  };

  const getStatistics = () => {
    let totalItems = inventoryItems.length;
    let matchedItems = 0;
    let shortageItems = 0;
    let excessItems = 0;
    let totalValue = 0;

    inventoryItems.forEach(item => {
      const status = getStockStatus(item);
      if (status === 'normal') matchedItems++;
      else if (status === 'shortage') shortageItems++;
      else if (status === 'excess') excessItems++;
      
      totalValue += item.system_quantity * item.average_cost;
    });

    return {
      totalItems,
      matchedItems,
      shortageItems,
      excessItems,
      totalValue,
      matchPercentage: totalItems > 0 ? ((matchedItems / totalItems) * 100).toFixed(1) : '0'
    };
  };

  const stats = getStatistics();

  return (
    <div className="container mx-auto p-6" dir="rtl">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <ClipboardCheck className="w-8 h-8" />
          الجرد الدوري
        </h1>
      </div>

      {/* اختيار المخزن */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex gap-4 items-end">
            <div className="flex-1">
              <label className="block text-sm font-medium mb-2">المخزن</label>
              <Select value={selectedWarehouse} onValueChange={setSelectedWarehouse}>
                <SelectTrigger>
                  <SelectValue placeholder="اختر المخزن للجرد" />
                </SelectTrigger>
                <SelectContent>
                  {warehouses.map(wh => (
                    <SelectItem key={wh.id} value={wh.id.toString()}>
                      {wh.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {selectedWarehouse && !isCounting && (
              <Button onClick={handleStartCount} className="flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4" />
                بدء الجرد
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {selectedWarehouse && (
        <>
          {/* إحصائيات الجرد */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
            <Card>
              <CardContent className="pt-6">
                <div className="text-sm text-gray-500 mb-1">إجمالي الأصناف</div>
                <div className="text-2xl font-bold">{stats.totalItems}</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="text-sm text-gray-500 mb-1">متطابق</div>
                <div className="text-2xl font-bold text-green-600">{stats.matchedItems}</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="text-sm text-gray-500 mb-1">نقص</div>
                <div className="text-2xl font-bold text-red-600">{stats.shortageItems}</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="text-sm text-gray-500 mb-1">زيادة</div>
                <div className="text-2xl font-bold text-blue-600">{stats.excessItems}</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="text-sm text-gray-500 mb-1">نسبة المطابقة</div>
                <div className="text-2xl font-bold">{stats.matchPercentage}%</div>
              </CardContent>
            </Card>
          </div>

          {/* جدول الجرد */}
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle>قائمة الجرد - {warehouses.find(w => w.id === parseInt(selectedWarehouse))?.name}</CardTitle>
                {isCounting && (
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={handleCancelCount}>
                      إلغاء
                    </Button>
                    <Button onClick={handleSaveCount} className="flex items-center gap-2">
                      <Save className="w-4 h-4" />
                      حفظ الجرد
                    </Button>
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-right p-3 font-medium">كود الصنف</th>
                      <th className="text-right p-3 font-medium">اسم الصنف</th>
                      <th className="text-right p-3 font-medium">الكمية النظامية</th>
                      <th className="text-right p-3 font-medium">الكمية المحسوبة</th>
                      <th className="text-right p-3 font-medium">الفرق</th>
                      <th className="text-right p-3 font-medium">الحالة</th>
                      <th className="text-right p-3 font-medium">ملاحظات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {inventoryItems.map((item) => {
                      const status = getStockStatus(item);
                      const difference = calculateDifference(item);
                      const counted = countedItems.get(item.product_id);
                      
                      return (
                        <tr key={item.product_id} className="border-b hover:bg-gray-50">
                          <td className="p-3 font-medium">{item.product_code}</td>
                          <td className="p-3">
                            <div className="font-medium">{item.product_name}</div>
                            <div className="text-sm text-gray-500">{item.unit_name || ''}</div>
                          </td>
                          <td className="p-3">
                            <span className="font-medium">{item.system_quantity.toFixed(2)}</span>
                          </td>
                          <td className="p-3">
                            {isCounting ? (
                              <Input
                                type="number"
                                step="0.01"
                                value={counted?.counted_quantity || item.system_quantity}
                                onChange={(e) => handleCountedQuantityChange(item.product_id, e.target.value)}
                                className="w-24"
                              />
                            ) : (
                              <span className="font-medium">{item.system_quantity.toFixed(2)}</span>
                            )}
                          </td>
                          <td className="p-3">
                            <span className={`font-medium ${difference > 0 ? 'text-blue-600' : difference < 0 ? 'text-red-600' : 'text-green-600'}`}>
                              {difference > 0 ? '+' : ''}{difference.toFixed(2)}
                            </span>
                          </td>
                          <td className="p-3">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStockStatusColor(status)}`}>
                              {getStockStatusLabel(status)}
                            </span>
                          </td>
                          <td className="p-3">
                            {isCounting ? (
                              <Input
                                value={counted?.notes || ''}
                                onChange={(e) => handleNotesChange(item.product_id, e.target.value)}
                                placeholder="ملاحظات"
                                className="w-32"
                              />
                            ) : (
                              <span className="text-sm text-gray-500">-</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}